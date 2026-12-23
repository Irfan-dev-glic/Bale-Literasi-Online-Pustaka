import type { BookStatus } from '@/types/book';

interface BookAvailabilityProps {
  status: BookStatus;
  stokTersedia: number;
  stokTotal: number;
  compact?: boolean;
}

export function BookAvailability({
  status,
  stokTersedia,
  stokTotal,
  compact = false,
}: BookAvailabilityProps) {
  if (status === 'dalam_perbaikan') {
    return (
      <span
        className={`inline-block rounded-full border border-[#D4C39A] bg-[#FFF8E1] font-semibold text-[#9A5D12] ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        }`}
      >
        Perbaikan
      </span>
    );
  }

  if (status === 'nonaktif') {
    return (
      <span
        className={`inline-block rounded-full border border-[#BBDEFB] bg-[#EEF6FD] font-semibold text-[#425B76] ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        }`}
      >
        Nonaktif
      </span>
    );
  }

  if (stokTersedia <= 0) {
    return (
      <span
        className={`inline-block rounded-full border border-[#B4443A]/35 bg-[#B4443A]/10 font-semibold text-[#B4443A] ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        }`}
      >
        Stok habis{!compact ? ` (0/${stokTotal})` : ''}
      </span>
    );
  }

  return (
    <span
      className={`inline-block rounded-full border border-[#2D6A4F]/30 bg-[#2D6A4F]/10 font-semibold text-[#2D6A4F] ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      Tersedia{!compact ? ` (${stokTersedia}/${stokTotal})` : ''}
    </span>
  );
}
