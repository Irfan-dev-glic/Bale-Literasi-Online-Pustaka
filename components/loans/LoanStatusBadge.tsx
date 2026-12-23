import type { LoanStatus } from '@/types/loan';

export const LOAN_STATUS_LABELS: Record<LoanStatus, string> = {
  menunggu_verifikasi: 'Menunggu Verifikasi',
  disetujui: 'Disetujui (Reservasi)',
  dipinjam: 'Dipinjam',
  terlambat: 'Terlambat',
  dikembalikan: 'Dikembalikan',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
  hilang: 'Hilang',
};

export const LOAN_STATUS_CLASSES: Record<LoanStatus, string> = {
  menunggu_verifikasi: 'text-[#0D47A1]',
  disetujui: 'text-[#0D47A1]',
  dipinjam: 'text-[#0B2545]',
  terlambat: 'text-[#B4443A]',
  dikembalikan: 'text-[#2D6A4F]',
  ditolak: 'text-[#425B76]',
  dibatalkan: 'text-[#425B76]',
  hilang: 'text-[#B4443A]',
};

export function LoanStatusBadge({ status }: { status: LoanStatus }) {
  return <span className={`font-semibold ${LOAN_STATUS_CLASSES[status]}`}>{LOAN_STATUS_LABELS[status]}</span>;
}
