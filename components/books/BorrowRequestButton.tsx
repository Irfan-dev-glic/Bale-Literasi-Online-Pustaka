'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { startRouteProgress } from '@/components/layout/RouteProgressBar';

interface BorrowRequestButtonProps {
  bookId: string;
  bookSlug: string;
  disabled: boolean;
  fullWidth?: boolean;
}

export function BorrowRequestButton({
  bookId,
  bookSlug,
  disabled,
  fullWidth = false,
}: BorrowRequestButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStartBorrow() {
    if (disabled || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/borrow-request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId, bookSlug }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Gagal membuat kode pengajuan.');
        setLoading(false);
        return;
      }

      startRouteProgress();
      router.push(`/pinjam/${encodeURIComponent(data.kode)}?slug=${encodeURIComponent(bookSlug)}`);
    } catch {
      setError('Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.');
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled || loading}
        onClick={handleStartBorrow}
        className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
          fullWidth ? 'w-full' : 'w-full sm:w-auto'
        } ${
          disabled
            ? 'cursor-not-allowed border border-[#90CAF9] bg-[#E3F2FD] text-[#425B76]'
            : 'bg-[#0D47A1] text-[#FFFFFF] hover:bg-[#1565C0] active:scale-[0.99]'
        }`}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Menyiapkan kode...</span>
          </>
        ) : disabled ? (
          <span>Stok tidak tersedia</span>
        ) : (
          <>
            <span>Ajukan Peminjaman</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>

      {error && (
        <p role="alert" className="mt-2.5 text-xs text-[#B4443A]">
          {error}
        </p>
      )}
    </div>
  );
}
