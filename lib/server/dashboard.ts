import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { mapDbLoanToLoan, mapDbSettingsToAdmin } from '@/lib/supabase/schema-adapter';
import { evaluateLoanReminder, getWitaNow, type ReminderEvaluation } from '@/lib/utils/date';
import type { Loan } from '@/types/loan';

export interface ReminderQueueItem {
  loan: Loan;
  evaluation: ReminderEvaluation;
}

export async function getDashboardSummary() {
  const supabase = createSupabaseServiceClient();

  const [{ data: settingsRow }, { data: loansRows }, { count: failedSubsCount }] =
    await Promise.all([
      supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('loans')
        .select('*, book:books(*)')
        .in('status', ['menunggu_verifikasi', 'disetujui', 'dipinjam'])
        .order('created_at', { ascending: false }),
      supabase
        .from('form_submissions')
        .select('*', { count: 'exact', head: true })
        .in('status', ['gagal', 'data_tidak_valid', 'kode_tidak_valid', 'kode_kedaluwarsa']),
    ]);

  const settings = mapDbSettingsToAdmin(settingsRow as Record<string, unknown> | null);
  const loans = ((loansRows ?? []) as Record<string, unknown>[]).map(mapDbLoanToLoan);
  const witaNow = getWitaNow();

  const waitingVerification = loans.filter((l) => l.status === 'menunggu_verifikasi');
  const approvedReserved = loans.filter((l) => l.status === 'disetujui');
  const activeBorrowed = loans.filter((l) => l.status === 'dipinjam');

  const reminderItems: ReminderQueueItem[] = loans
    .filter((l) => l.status === 'dipinjam' || l.status === 'terlambat')
    .map((loan) => {
      const evaluation = evaluateLoanReminder(
        loan.tanggal_jatuh_tempo,
        loan.status,
        settings.jam_selesai
      );
      return { loan, evaluation };
    })
    .filter(
      (item): item is ReminderQueueItem =>
        Boolean(item.evaluation) && item.evaluation!.category !== 'AMAN'
    )
    .sort((a, b) => a.evaluation.daysUntilDue - b.evaluation.daysUntilDue);

  const overdueLoans = reminderItems
    .filter((item) => item.evaluation.category === 'TERLAMBAT')
    .map((item) => item.loan);

  const configWarnings: string[] = [];
  if (!settings.konfirmasi_jam_selesai) {
    configWarnings.push(
      `Jam selesai kegiatan (${settings.jam_selesai} WITA) belum dikonfirmasi sebagai batas akhir penandaan terlambat.`
    );
  }
  if (!settings.google_form_url) {
    configWarnings.push('URL Google Form peminjaman belum diisi.');
  }
  if (!settings.batas_batal_reservasi_final) {
    configWarnings.push('Kebijakan batas waktu pembatalan reservasi yang belum diambil belum difinalisasi.');
  }
  if (!settings.penanganan_libur_final) {
    configWarnings.push('Kebijakan penanganan tanggal jatuh tempo saat kegiatan libur belum difinalisasi.');
  }
  if (!settings.masa_simpan_data_final) {
    configWarnings.push('Kebijakan masa simpan & penghapusan data pribadi peminjam belum difinalisasi.');
  }
  if (!settings.kebijakan_pengajuan_ganda_final) {
    configWarnings.push('Kebijakan beberapa pengajuan menunggu untuk peminjam yang sama belum difinalisasi.');
  }

  return {
    settings,
    witaNow,
    waitingVerification,
    approvedReserved,
    activeBorrowed,
    overdueLoans,
    reminderItems,
    configWarnings,
    failedSubsCount: failedSubsCount ?? 0,
  };
}
