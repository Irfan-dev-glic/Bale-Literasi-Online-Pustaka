export const WITA_TIMEZONE = 'Asia/Makassar';

export interface WitaNow {
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:mm
  dayIndex: number; // 0=Minggu .. 6=Sabtu
  dayNameId: string;
}

const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function getWitaNow(referenceDate: Date = new Date()): WitaNow {
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: WITA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: WITA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const dateStr = dateFormatter.format(referenceDate);
  const timeStr = timeFormatter.format(referenceDate);
  const [y, m, d] = dateStr.split('-').map(Number);
  const utcMidday = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dayIndex = utcMidday.getUTCDay();

  return {
    dateStr,
    timeStr,
    dayIndex,
    dayNameId: DAY_NAMES_ID[dayIndex] ?? 'Sabtu',
  };
}

export function diffCalendarDays(targetDateStr: string, fromDateStr: string): number {
  const [ty, tm, td] = targetDateStr.split('-').map(Number);
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  return Math.round((targetUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export function addCalendarDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export type ReminderCategory = 'H-3' | 'H-2' | 'H-1' | 'H' | 'TERLAMBAT' | 'AMAN';

export interface ReminderEvaluation {
  category: ReminderCategory;
  daysUntilDue: number;
  label: string;
  isAfterSessionEnd: boolean;
}

export function evaluateLoanReminder(
  tanggalJatuhTempo: string | null,
  status: string,
  jamSelesai: string,
  referenceDate: Date = new Date()
): ReminderEvaluation | null {
  if (!tanggalJatuhTempo || !['dipinjam', 'terlambat'].includes(status)) {
    return null;
  }

  const nowWita = getWitaNow(referenceDate);
  const diff = diffCalendarDays(tanggalJatuhTempo, nowWita.dateStr);
  const isAfterEndTime = nowWita.timeStr > jamSelesai;

  if (status === 'terlambat' || diff < 0 || (diff === 0 && isAfterEndTime)) {
    const overdueDays = diff < 0 ? Math.abs(diff) : 0;
    return {
      category: 'TERLAMBAT',
      daysUntilDue: diff,
      label:
        overdueDays > 0
          ? `Terlambat ${overdueDays} hari (batas ${tanggalJatuhTempo})`
          : `Terlambat (lewat pukul ${jamSelesai} WITA hari ini)`,
      isAfterSessionEnd: true,
    };
  }

  if (diff === 0) {
    return {
      category: 'H',
      daysUntilDue: 0,
      label: `Jatuh tempo hari ini (s.d. ${jamSelesai} WITA)`,
      isAfterSessionEnd: false,
    };
  }

  if (diff === 1) {
    return {
      category: 'H-1',
      daysUntilDue: 1,
      label: 'H-1 (besok)',
      isAfterSessionEnd: false,
    };
  }

  if (diff === 2) {
    return {
      category: 'H-2',
      daysUntilDue: 2,
      label: 'H-2 (2 hari lagi)',
      isAfterSessionEnd: false,
    };
  }

  if (diff === 3) {
    return {
      category: 'H-3',
      daysUntilDue: 3,
      label: 'H-3 (3 hari lagi)',
      isAfterSessionEnd: false,
    };
  }

  return {
    category: 'AMAN',
    daysUntilDue: diff,
    label: `${diff} hari lagi`,
    isAfterSessionEnd: false,
  };
}

export function formatDateId(dateOrIso: string | null | undefined): string {
  if (!dateOrIso) return '—';
  try {
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateOrIso);
    const date = isDateOnly ? new Date(`${dateOrIso}T12:00:00+08:00`) : new Date(dateOrIso);
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: WITA_TIMEZONE,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateOrIso;
  }
}

export function formatDateTimeWita(isoStr: string | null | undefined): string {
  if (!isoStr) return '—';
  try {
    const date = new Date(isoStr);
    return (
      new Intl.DateTimeFormat('id-ID', {
        timeZone: WITA_TIMEZONE,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(date) + ' WITA'
    );
  } catch {
    return isoStr;
  }
}
