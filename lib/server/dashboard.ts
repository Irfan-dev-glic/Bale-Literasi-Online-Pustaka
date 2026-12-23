import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { evaluateLoanReminder, getWitaNow, type ReminderEvaluation } from '@/lib/utils/date';
import type { AdminSettings } from '@/types/admin';
import type { Loan } from '@/types/loan';

export interface ReminderQueueItem {
  loan: Loan;
  evaluation: ReminderEvaluation;
}

export async function getDashboardSummary() {
  const supabase = createSupabaseServiceClient();

  const [{ data: settingsRow }, { data: loansRows }, { count: failedSubsCount }] =
    await Promise.all([
      supabase.from('settings').select('*').eq('id', 1).single(),
      supabase
        .from('loans')
        .select('*, book:books(id, judul, slug, penulis, lokasi_rak, stok_tersedia, stok_total)')
        .in('status', ['menunggu_verifikasi', 'disetujui', 'dipinjam', 'terlambat'])
        .order('created_at', { ascending: false }),
      supabase
        .from('form_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('status_pemrosesan', 'failed'),
    ]);

  const settings = settingsRow as AdminSettings;
  const loans = (loansRows ?? []) as Loan[];
  const witaNow = getWitaNow();

  const waitingVerification = loans.filter((l) => l.status === 'menunggu_verifikasi');
  const approvedReserved = loans.filter((l) => l.status === 'disetujui');
  const activeBorrowed = loans.filter((l) => l.status === 'dipinjam');
  const overdueLoans = loans.filter((l) => l.status === 'terlambat');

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
