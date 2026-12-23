import {
  DEFAULT_TIMEZONE,
  calculateOfficialDueDate,
  diffCalendarDays,
  getTimeParts,
  isValidHHMM,
} from '@/lib/utils/date';
import type { LoanStatus } from '@/types/loan';

export type ReminderBucket = 'H-3' | 'H-2' | 'H-1' | 'H' | 'TERLAMBAT' | 'AMAN';

export interface DueDateEvaluation {
  effectiveStatus: LoanStatus;
  bucket: ReminderBucket;
  daysUntilDue: number;
  isOverdue: boolean;
  warningMissingClosingTime: boolean;
  label: string;
}

/**
 * SUMBER KEBENARAN UTAMA STATUS `terlambat`:
 * Status efektif `terlambat` dihitung secara dinamis dari:
 * 1. `tanggal_kembali_aktual === null` (belum dikembalikan),
 * 2. `status` bernilai `'dipinjam'` atau `'terlambat'`,
 * 3. `tanggal_jatuh_tempo` dibandingkan terhadap tanggal & `jam_selesai` kegiatan
 *    yang tercatat di `settings` dalam zona waktu `Asia/Makassar`.
 *
 * Apabila `jam_selesai` belum tersedia atau tidak valid, sistem tidak mengarang
 * jam batas baru dan mengembalikan `warningMissingClosingTime: true`.
 */
export function evaluateLoanDueStatus(params: {
  status: LoanStatus;
  tanggalJatuhTempo: string | null;
  tanggalKembaliAktual: string | null;
  jamSelesai: string | null | undefined;
  timeZone?: string;
  referenceDate?: Date;
}): DueDateEvaluation | null {
  if (
    params.tanggalKembaliAktual !== null ||
    !params.tanggalJatuhTempo ||
    !['dipinjam', 'terlambat'].includes(params.status)
  ) {
    return null;
  }

  const tz = params.timeZone || DEFAULT_TIMEZONE;
  const nowParts = getTimeParts(params.referenceDate ?? new Date(), tz);
  const diff = diffCalendarDays(params.tanggalJatuhTempo, nowParts.dateStr);
  const hasClosingTime = isValidHHMM(params.jamSelesai);

  if (params.status === 'terlambat' || diff < 0) {
    const overdueDays = diff < 0 ? Math.abs(diff) : 0;
    return {
      effectiveStatus: 'terlambat',
      bucket: 'TERLAMBAT',
      daysUntilDue: diff,
      isOverdue: true,
      warningMissingClosingTime: !hasClosingTime,
      label:
        overdueDays > 0
          ? `Terlambat ${overdueDays} hari (jatuh tempo ${params.tanggalJatuhTempo})`
          : `Terlambat (batas ${params.tanggalJatuhTempo})`,
    };
  }

  if (diff === 0) {
    if (!hasClosingTime) {
      return {
        effectiveStatus: 'dipinjam',
        bucket: 'H',
        daysUntilDue: 0,
        isOverdue: false,
        warningMissingClosingTime: true,
        label: 'Jatuh tempo hari ini (jam akhir kegiatan belum ditetapkan)',
      };
    }

    if (nowParts.timeStr > params.jamSelesai!.trim()) {
      return {
        effectiveStatus: 'terlambat',
        bucket: 'TERLAMBAT',
        daysUntilDue: 0,
        isOverdue: true,
        warningMissingClosingTime: false,
        label: `Terlambat (lewat pukul ${params.jamSelesai!.trim()} WITA hari ini)`,
      };
    }

    return {
      effectiveStatus: 'dipinjam',
      bucket: 'H',
      daysUntilDue: 0,
      isOverdue: false,
      warningMissingClosingTime: false,
      label: `Jatuh tempo hari ini (s.d. ${params.jamSelesai!.trim()} WITA)`,
    };
  }

  if (diff === 1) {
    return {
      effectiveStatus: 'dipinjam',
      bucket: 'H-1',
      daysUntilDue: 1,
      isOverdue: false,
      warningMissingClosingTime: !hasClosingTime,
      label: 'H-1 (besok)',
    };
  }
  if (diff === 2) {
    return {
      effectiveStatus: 'dipinjam',
      bucket: 'H-2',
      daysUntilDue: 2,
      isOverdue: false,
      warningMissingClosingTime: !hasClosingTime,
      label: 'H-2 (2 hari lagi)',
    };
  }
  if (diff === 3) {
    return {
      effectiveStatus: 'dipinjam',
      bucket: 'H-3',
      daysUntilDue: 3,
      isOverdue: false,
      warningMissingClosingTime: !hasClosingTime,
      label: 'H-3 (3 hari lagi)',
    };
  }

  return {
    effectiveStatus: 'dipinjam',
    bucket: 'AMAN',
    daysUntilDue: diff,
    isOverdue: false,
    warningMissingClosingTime: !hasClosingTime,
    label: `${diff} hari lagi`,
  };
}

export { calculateOfficialDueDate };
