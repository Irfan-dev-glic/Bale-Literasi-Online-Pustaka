import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { googleFormPayloadSchema } from '@/lib/validation/form-schema';
import { normalizeIndonesianPhone } from '@/lib/utils/phone';
import type { SubmissionProcessingStatus } from '@/types/form-submission';

export interface ProcessSubmissionResult {
  ok: boolean;
  duplicate?: boolean;
  submissionId: string | null;
  loanId?: string | null;
  status: SubmissionProcessingStatus;
  message: string;
}

/**
 * Memproses respons Google Form sesuai skema Migrasi 1–3:
 * - Tabel `form_submissions` (`external_response_id`, `request_code_id`, `submitted_code`, `payload`, `status`, `failure_reason`, `retry_count`)
 * - Membedakan `kode_tidak_valid` dan `kode_kedaluwarsa` dari status peminjaman `ditolak`.
 * - Tidak mengurangi stok tersedia.
 */
export async function processGoogleFormSubmission(params: {
  payload: Record<string, unknown>;
  source: 'webhook' | 'manual_import';
  adminId?: string;
  existingSubmissionId?: string;
}): Promise<ProcessSubmissionResult> {
  const supabase = createSupabaseServiceClient();
  const parsed = googleFormPayloadSchema.safeParse(params.payload);

  const rawResponseId =
    typeof params.payload.response_id === 'string' && params.payload.response_id.trim()
      ? params.payload.response_id.trim()
      : null;

  const rawKode =
    typeof params.payload.kode_pengajuan === 'string' && params.payload.kode_pengajuan.trim()
      ? params.payload.kode_pengajuan.trim().toUpperCase()
      : null;

  let submissionId = params.existingSubmissionId ?? null;
  let existingRetryCount = 0;

  if (!submissionId) {
    if (rawResponseId) {
      const { data: existing } = await supabase
        .from('form_submissions')
        .select('id, status, retry_count')
        .eq('external_response_id', rawResponseId)
        .maybeSingle();

      if (existing) {
        existingRetryCount = Number(existing.retry_count ?? 0);
        const { data: linkedLoan } = await supabase
          .from('loans')
          .select('id')
          .eq('form_submission_id', existing.id)
          .maybeSingle();

        if (existing.status === 'diproses' && linkedLoan) {
          return {
            ok: true,
            duplicate: true,
            submissionId: existing.id,
            loanId: linkedLoan.id,
            status: 'duplicate_ignored',
            message: 'Respons dengan ID tersebut sudah diproses sebelumnya (duplikat diabaikan).',
          };
        }

        if (params.source === 'webhook') {
          return {
            ok: true,
            duplicate: true,
            submissionId: existing.id,
            status: 'duplicate_ignored',
            message:
              'Respons sudah tercatat sebelumnya (' +
              existing.status +
              '). Gunakan fitur proses ulang di dasbor admin.',
          };
        }

        submissionId = existing.id;
      }
    }

    if (!submissionId) {
      const fallbackId = rawResponseId ?? `invalid-${Date.now()}`;
      const { data: inserted, error: insErr } = await supabase
        .from('form_submissions')
        .insert({
          external_response_id: fallbackId,
          submitted_code: rawKode,
          payload: { ...params.payload, _source: params.source },
          status: 'diterima',
        })
        .select('id')
        .single();

      if (insErr || !inserted) {
        return {
          ok: false,
          submissionId: null,
          status: 'failed',
          message: insErr?.message ?? 'Gagal menyimpan log respons formulir.',
        };
      }
      submissionId = inserted.id;
    }
  } else {
    const { data: subRow } = await supabase
      .from('form_submissions')
      .select('retry_count')
      .eq('id', submissionId)
      .maybeSingle();
    existingRetryCount = Number(subRow?.retry_count ?? 0);
  }

  async function markSubmission(
    dbStatus: 'diproses' | 'kode_tidak_valid' | 'kode_kedaluwarsa' | 'data_tidak_valid' | 'gagal',
    uiStatus: SubmissionProcessingStatus,
    message: string,
    loanId: string | null = null,
    requestCodeId: string | null = null
  ): Promise<ProcessSubmissionResult> {
    await supabase
      .from('form_submissions')
      .update({
        status: dbStatus,
        failure_reason: dbStatus === 'diproses' ? null : message,
        request_code_id: requestCodeId,
        retry_count: params.existingSubmissionId ? existingRetryCount + 1 : existingRetryCount,
        processed_at: new Date().toISOString(),
      })
      .eq('id', submissionId);

    return {
      ok: dbStatus === 'diproses',
      submissionId,
      loanId,
      status: uiStatus,
      message,
    };
  }

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Data formulir tidak valid.';
    return markSubmission('data_tidak_valid', 'failed', firstIssue);
  }

  const data = parsed.data;
  if (!data.persetujuan_data) {
    return markSubmission(
      'data_tidak_valid',
      'failed',
      'Persetujuan penggunaan data belum dicentang.'
    );
  }

  let normalizedPhone: string;
  try {
    normalizedPhone = normalizeIndonesianPhone(data.no_hp);
  } catch (err) {
    return markSubmission(
      'data_tidak_valid',
      'failed',
      err instanceof Error ? err.message : 'Format nomor HP tidak valid.'
    );
  }

  const upperCode = data.kode_pengajuan.toUpperCase();

  // Validasi kode pengajuan di request_codes
  const { data: reqCode } = await supabase
    .from('request_codes')
    .select('id, code, book_id, status, expires_at')
    .eq('code', upperCode)
    .maybeSingle();

  if (!reqCode) {
    return markSubmission(
      'kode_tidak_valid',
      'kode_tidak_valid',
      `Kode pengajuan "${upperCode}" tidak ditemukan. Perlu pemeriksaan admin.`
    );
  }

  const isExpired =
    reqCode.status === 'kedaluwarsa' ||
    new Date(reqCode.expires_at).getTime() < Date.now();

  if (isExpired) {
    await supabase
      .from('request_codes')
      .update({ status: 'kedaluwarsa' })
      .eq('id', reqCode.id);

    return markSubmission(
      'kode_kedaluwarsa',
      'kode_kedaluwarsa',
      `Kode pengajuan "${upperCode}" telah kedaluwarsa. Dicatat terpisah dari status ditolak.`,
      null,
      reqCode.id
    );
  }

  // Pastikan tidak ada loan ganda untuk form_submission_id yang sama
  const { data: existingLoan } = await supabase
    .from('loans')
    .select('id')
    .eq('form_submission_id', submissionId)
    .maybeSingle();

  if (existingLoan) {
    await markSubmission(
      'diproses',
      'processed',
      'Respons sudah terhubung ke pengajuan sebelumnya.',
      existingLoan.id,
      reqCode.id
    );
    return {
      ok: true,
      duplicate: true,
      submissionId,
      loanId: existingLoan.id,
      status: 'duplicate_ignored',
      message: 'Respons sudah terhubung ke pengajuan sebelumnya.',
    };
  }

  const { data: loan, error: loanErr } = await supabase
    .from('loans')
    .insert({
      book_id: reqCode.book_id,
      form_submission_id: submissionId,
      borrower_name: data.nama_peminjam,
      phone_raw: data.no_hp,
      phone_normalized: normalizedPhone,
      address: data.alamat,
      planned_return_date: data.tanggal_rencana_kembali || null,
      status: 'menunggu_verifikasi',
    })
    .select('id')
    .single();

  if (loanErr || !loan) {
    return markSubmission(
      'gagal',
      'failed',
      loanErr?.message ?? 'Gagal membuat pengajuan menunggu_verifikasi.',
      null,
      reqCode.id
    );
  }

  if (reqCode.status === 'aktif') {
    await supabase
      .from('request_codes')
      .update({ status: 'terpakai', used_at: new Date().toISOString() })
      .eq('id', reqCode.id);
  }

  await supabase.from('loan_events').insert({
    loan_id: loan.id,
    event_type: params.source === 'webhook' ? 'submitted_webhook' : 'submitted_manual_import',
    from_status: null,
    to_status: 'menunggu_verifikasi',
    actor_admin_id: params.adminId ?? null,
    note: `Respons formulir (${upperCode}) diterima melalui ${params.source} untuk verifikasi admin.`,
  });

  if (params.adminId) {
    await supabase.from('activity_logs').insert({
      actor_admin_id: params.adminId,
      action: 'manual_import_submission',
      entity_type: 'loans',
      entity_id: loan.id,
      details: { response_id: data.response_id, submitted_code: upperCode },
    });
  }

  return markSubmission(
    'diproses',
    'processed',
    'Pengajuan diterima dan berstatus menunggu_verifikasi. Stok belum berubah.',
    loan.id,
    reqCode.id
  );
}

export async function reprocessFormSubmissionById(
  submissionId: string,
  adminId?: string
): Promise<ProcessSubmissionResult> {
  const supabase = createSupabaseServiceClient();
  const { data: row, error } = await supabase
    .from('form_submissions')
    .select('*')
    .eq('id', submissionId)
    .maybeSingle();

  if (error || !row) {
    throw new Error('SUBMISSION_NOT_FOUND');
  }

  const { data: linkedLoan } = await supabase
    .from('loans')
    .select('id')
    .eq('form_submission_id', row.id)
    .maybeSingle();

  if (row.status === 'diproses' && linkedLoan) {
    return {
      ok: true,
      duplicate: true,
      submissionId: row.id,
      loanId: linkedLoan.id,
      status: 'duplicate_ignored',
      message: 'Respons ini sudah pernah diproses dan terhubung ke data peminjaman.',
    };
  }

  const payload = (row.payload ?? {}) as Record<string, unknown>;
  const source = payload._source === 'manual_import' ? 'manual_import' : 'webhook';

  return processGoogleFormSubmission({
    payload,
    source,
    adminId,
    existingSubmissionId: row.id,
  });
}
