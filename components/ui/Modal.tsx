'use client';

import { X } from 'lucide-react';
import { cn } from '@/lib/utils/format';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClassName?: string;
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidthClassName = 'max-w-lg',
}: ModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div
        className={cn(
          'max-h-[90vh] w-full overflow-y-auto rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6',
          maxWidthClassName
        )}
      >
        <div className="flex items-center justify-between border-b border-[#BBDEFB] pb-3">
          <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#BBDEFB] text-[#425B76] hover:text-[#0D47A1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
