import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { formWebhookSchema } from '@/lib/validation/form-submission';
import { normalizeIndonesianPhone } from '@/lib/utils/phone';
import type { FormSubmission } from '@/types/form-submission';

export interface ProcessSubmissionResult {
  ok: boolean;
  duplicate?: boolean;
  status: 'processed' | 'failed' | 'duplicate_ignored';
  submissionId?: string;
  loanId?: string;
  message: string;
}

export async function getFormSubmissions(limit = 100): Promise<FormSubmission[]> {
  const supabase = createSupabaseServiceClient();
  const { data } = await supabase
    .from('form_submissions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  return (data ?? []) as FormSubmission[];
}

export async function processFormSubmission(params: {
  payload: Record<string, unknown>;
  source: 'webhook' | 'manual_import';
  adminId?: string;
  retrySubmissionId?: string;
}): Promise<ProcessSubmissionResult> {
  const supabase = createSupabaseServiceClient();
  const rawPayload = params.payload;

  const rawResponseId =
    typeof rawPayload.response_id === 'string' ? rawPayload.response_id.trim() : '';
  const rawKode =
    typeof rawPayload.kode_pengajuan === 'string' ? rawPayload.kode_pengajuan.trim() : null;

  if (!rawResponseId || rawResponseId.length < 3) {
    return {
      ok: false,
      status: 'failed',
      message: 'ID respons unik (response_id) wajib disertakan.',
    };
  }

  const { data: existingSub } = await supabase
    .from('form_submissions')
    .select('*')
    .eq('id_respons_unik', rawResponseId)
    .maybeSingle();

  let submissionId: string;

  if (existingSub) {
    if (existingSub.status_pemrosesan === 'processed' && existingSub.loan_id) {
      return {
        ok: true,
        duplicate: true,
        status: 'duplicate_ignored',
        submissionId: existingSub.id,
        loanId: existingSub.loan_id,
        message: 'Respons dengan ID unik ini sudah pernah diproses sebelumnya.',
      };
    }

    if (params.source === 'webhook' && !params.retrySubmissionId) {
      return {
        ok: true,
        duplicate: true,
        status: 'duplicate_ignored',
        submissionId: existingSub.id,
        message:
          'ID respons sudah tercatat sebelumnya (status: ' +
          existingSub.status_pemrosesan +
          '). Gunakan import/proses ulang di dasbor admin jika ingin memperbaiki.',
      };
    }

    const { error: updateErr } = await supabase
      .from('form_submissions')
      .update({
        kode_pengajuan: rawKode,
        raw_payload: rawPayload,
        status_pemrosesan: 'pending',
        pesan_error: null,
      })
      .eq('id', existingSub.id);

    if (updateErr) {
      return {
        ok: false,
        status: 'failed',
        message: 'Gagal memperbarui catatan respons yang akan diproses ulang.',
      };
    }
    submissionId = existingSub.id;
  } else {
    const { data: insertedSub, error: insertSubErr } = await supabase
      .from('form_submissions')
      .insert({
        id_respons_unik: rawResponseId,
        kode_pengajuan: rawKode,
        sumber: params.source,
        raw_payload: rawPayload,
        status_pemrosesan: 'pending',
      })
      .select('id')
      .single();

    if (insertSubErr || !insertedSub) {
      return {
        ok: false,
        status: 'failed',
        message: 'Gagal menyimpan log respons mentah.',
      };
    }
    submissionId = insertedSub.id;
  }

  const markFailed = async (errorMessage: string): Promise<ProcessSubmissionResult> => {
    await supabase
      .from('form_submissions')
      .update({
        status_pemrosesan: 'failed',
        pesan_error: errorMessage,
        processed_at: new Date().toISOString(),
      })
      .eq('id', submissionId);

    return {
      ok: false,
      status: 'failed',
      submissionId,
      message: errorMessage,
    };
  };

  const parsed = formWebhookSchema.safeParse(rawPayload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return markFailed(
      `Validasi input gagal: ${firstIssue?.path?.join('.') || 'field'} — ${firstIssue?.message}`
    );
  }

  const input = parsed.data;

  let noHpNormal: string;
  try {
    noHpNormal = normalizeIndonesianPhone(input.no_hp);
  } catch (err) {
    return markFailed(err instanceof Error ? err.message : 'Format nomor HP tidak valid.');
  }

  let resolvedBookId: string | null = null;

  if (input.book_id) {
    const { data: byId } = await supabase
      .from('books')
      .select('id')
      .eq('id', input.book_id)
      .maybeSingle();
    if (byId) resolvedBookId = byId.id;
  }

  if (!resolvedBookId && input.book_slug) {
    const { data: bySlug } = await supabase
      .from('books')
      .select('id')
      .eq('slug', input.book_slug)
      .maybeSingle();
    if (bySlug) resolvedBookId = bySlug.id;
  }

  if (!resolvedBookId && input.kode_pengajuan) {
    const { data: byCode } = await supabase
      .from('borrow_codes')
      .select('book_id')
      .eq('kode', input.kode_pengajuan)
      .maybeSingle();
    if (byCode) resolvedBookId = byCode.book_id;
  }

  if (!resolvedBookId && input.book_title) {
    const { data: byTitle } = await supabase
      .from('books')
      .select('id')
      .ilike('judul', input.book_title)
      .limit(1)
      .maybeSingle();
    if (byTitle) resolvedBookId = byTitle.id;
  }

  if (!resolvedBookId) {
    return markFailed(
      `Buku tidak dapat dicocokkan (kode: ${input.kode_pengajuan}, judul: ${input.book_title || '-'}). Periksa dan proses ulang di halaman Admin Peminjaman.`
    );
  }

  const { data: existingLoan } = await supabase
    .from('loans')
    .select('id')
    .eq('id_respons_form', input.response_id)
    .maybeSingle();

  if (existingLoan) {
    await supabase
      .from('form_submissions')
      .update({
        status_pemrosesan: 'processed',
        loan_id: existingLoan.id,
        processed_at: new Date().toISOString(),
      })
      .eq('id', submissionId);

    return {
      ok: true,
      duplicate: true,
      status: 'duplicate_ignored',
      submissionId,
      loanId: existingLoan.id,
      message: 'Pinjaman untuk respons ini sudah tercatat.',
    };
  }

  const { data: insertedLoan, error: loanErr } = await supabase
    .from('loans')
    .insert({
      kode_pengajuan: input.kode_pengajuan,
      nama_peminjam: input.nama_peminjam,
      no_hp_raw: input.no_hp,
      no_hp_normal: noHpNormal,
      alamat: input.alamat,
      book_id: resolvedBookId,
      tanggal_rencana_kembali: input.tanggal_rencana_kembali || null,
      status: 'menunggu_verifikasi',
      id_respons_form: input.response_id,
      submission_id: submissionId,
    })
    .select('id')
    .single();

  if (loanErr || !insertedLoan) {
    return markFailed('Gagal mencatat entri pengajuan peminjaman ke basis data.');
  }

  await supabase.from('loan_events').insert({
    loan_id: insertedLoan.id,
    jenis_peristiwa: params.source === 'webhook' ? 'submitted_webhook' : 'submitted_manual_import',
    admin_id: params.adminId ?? null,
    keterangan:
      params.source === 'webhook'
        ? 'Respons Google Form diterima melalui webhook untuk diverifikasi admin.'
        : 'Respons dimasukkan/diproses ulang secara manual oleh admin.',
  });

  if (params.adminId) {
    await supabase.from('activity_logs').insert({
      admin_id: params.adminId,
      aksi: 'manual_import_submission',
      entitas: 'loans',
      entitas_id: insertedLoan.id,
      detail: { response_id: input.response_id, kode_pengajuan: input.kode_pengajuan },
    });
  }

  await supabase
    .from('form_submissions')
    .update({
      status_pemrosesan: 'processed',
      pesan_error: null,
      loan_id: insertedLoan.id,
      processed_at: new Date().toISOString(),
    })
    .eq('id', submissionId);

  return {
    ok: true,
    status: 'processed',
    submissionId,
    loanId: insertedLoan.id,
    message: 'Pengajuan berhasil dicatat dengan status menunggu_verifikasi.',
  };
}
