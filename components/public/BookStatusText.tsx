import { AlertTriangle, CheckCircle2, Wrench, XCircle } from 'lucide-react';
import { BookStatus } from '@/types/database';

interface BookStatusTextProps {
  status: BookStatus;
  stokTersedia: number;
  stokTotal: number;
}

export function BookStatusText({ status, stokTersedia, stokTotal }: BookStatusTextProps) {
  if (status === 'dalam_perbaikan') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#425B76]">
        <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Dalam perbaikan</span>
      </span>
    );
  }

  if (status === 'nonaktif') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#425B76]">
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Tidak aktif</span>
      </span>
    );
  }

  if (stokTersedia <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B4443A]">
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="tabular-nums">Stok habis (0/{stokTotal})</span>
      </span>
    );
  }

  if (stokTersedia === 1) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A6712]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#E8B84B]" aria-hidden="true" />
        <span className="tabular-nums">Tersisa 1</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F6B4F]">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="tabular-nums">Tersedia ({stokTersedia})</span>
    </span>
  );
}
