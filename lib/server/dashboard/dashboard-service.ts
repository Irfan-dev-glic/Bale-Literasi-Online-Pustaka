import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import {
  mapActivityDaysToNames,
  mapDbLoanToLoan,
  formatTimeHHMM,
} from '@/lib/supabase/schema-adapter';
import { evaluateLoanDueStatus } from '@/lib/server/loans/due-date-service';
import { isValidHHMM, DEFAULT_TIMEZONE } from '@/lib/utils/date';
import type { Loan } from '@/types/loan';

export interface DashboardSummary {
  counts: {
    menunggu_verifikasi: number;
    disetujui: number;
    sedang_dipinjam: number;
    hilang: number;
    submission_bermasalah: number;
  };
  reminders: {
    h_minus_3: Loan[];
    h_minus_2: Loan[];
    h_minus_1: Loan[];
    hari_h: Loan[];
    terlambat: Loan[];
  };
  warnings: string[];
  settingsSnapshot: {
    hari_kegiatan: string[];
    jam_mulai: string;
    jam_selesai: string;
    konfirmasi_jam_selesai: boolean;
    zona_waktu: string;
  };
}

/**
 * Mengambil ringkasan dasbor admin (status terlambat dihitung dinamis di server).
 */
export async function getAdminDashboardSummary(
  referenceDate: Date = new Date()
): Promise<DashboardSummary> {
  const supabase = createSupabaseServiceClient();

  const [settingsRes, loansRes, failedSubRes] = await Promise.all([
    supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('loans')
      .select(
        '*, book:books(*), form_submission:form_submissions(id, external_response_id, submitted_code, request_code_id)'
      )
      .in('status', ['menunggu_verifikasi', 'disetujui', 'dipinjam', 'hilang']),
    supabase
      .from('form_submissions')
      .select('id', { count: 'exact', head: true })
      .in('status', ['kode_tidak_valid', 'kode_kedaluwarsa', 'data_tidak_valid', 'gagal']),
  ]);

  const settings = settingsRes.data;
  const jamMulai = formatTimeHHMM(settings?.activity_start_time, '16:00');
  const jamSelesai = formatTimeHHMM(settings?.activity_end_time, '');
  const zonaWaktu = settings?.timezone ?? DEFAULT_TIMEZONE;
  const warnings: string[] = [];

  if (!isValidHHMM(jamSelesai)) {
    warnings.push(
      'Jam akhir kegiatan belum tersedia di settings. Status keterlambatan tepat jam belum dapat dihitung.'
    );
  }

  const loans = ((loansRes.data ?? []) as Record<string, unknown>[]).map(mapDbLoanToLoan);
  const reminders = {
    h_minus_3: [] as Loan[],
    h_minus_2: [] as Loan[],
    h_minus_1: [] as Loan[],
    hari_h: [] as Loan[],
    terlambat: [] as Loan[],
  };

  let menungguVerifikasi = 0;
  let disetujui = 0;
  let sedangDipinjam = 0;
  let hilang = 0;

  for (const loan of loans) {
    if (loan.status === 'menunggu_verifikasi') menungguVerifikasi++;
    if (loan.status === 'disetujui') disetujui++;
    if (loan.status === 'hilang') hilang++;

    if (loan.status === 'dipinjam') {
      sedangDipinjam++;
      const evalResult = evaluateLoanDueStatus({
        status: loan.status,
        tanggalJatuhTempo: loan.tanggal_jatuh_tempo,
        tanggalKembaliAktual: loan.tanggal_kembali_aktual,
        jamSelesai,
        timeZone: zonaWaktu,
        referenceDate,
      });

      if (evalResult) {
        if (evalResult.bucket === 'H-3') reminders.h_minus_3.push(loan);
        else if (evalResult.bucket === 'H-2') reminders.h_minus_2.push(loan);
        else if (evalResult.bucket === 'H-1') reminders.h_minus_1.push(loan);
        else if (evalResult.bucket === 'H') reminders.hari_h.push(loan);
        else if (evalResult.bucket === 'TERLAMBAT') reminders.terlambat.push(loan);
      }
    }
  }

  return {
    counts: {
      menunggu_verifikasi: menungguVerifikasi,
      disetujui,
      sedang_dipinjam: sedangDipinjam,
      hilang,
      submission_bermasalah: failedSubRes.count ?? 0,
    },
    reminders,
    warnings,
    settingsSnapshot: {
      hari_kegiatan: mapActivityDaysToNames(settings?.activity_days),
      jam_mulai: jamMulai,
      jam_selesai: jamSelesai || '18:00',
      konfirmasi_jam_selesai: isValidHHMM(jamSelesai),
      zona_waktu: zonaWaktu,
    },
  };
}
