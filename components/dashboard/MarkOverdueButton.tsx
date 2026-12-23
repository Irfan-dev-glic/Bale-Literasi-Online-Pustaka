'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, Loader2 } from 'lucide-react';

export function MarkOverdueButton({ jamSelesai }: { jamSelesai: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  async function handleRun() {
    if (loading) return;
    setLoading(true);
    setResultMsg(null);
    try {
      const res = await fetch('/api/admin/loans/mark-overdue', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setResultMsg(data.error ?? 'Gagal memeriksa keterlambatan.');
      } else {
        setResultMsg(
          data.updatedCount > 0
            ? `${data.updatedCount} peminjaman diperbarui menjadi terlambat.`
            : `Tidak ada peminjaman baru yang melewati batas (${jamSelesai} WITA).`
        );
        router.refresh();
      }
    } catch {
      setResultMsg('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={loading}
        onClick={handleRun}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#BBDEFB] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#0D47A1] transition-colors hover:border-[#0D47A1] disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Clock className="h-4 w-4 text-[#0D47A1]" aria-hidden="true" />
        )}
        <span>Periksa &amp; Tandai Terlambat (Batas {jamSelesai} WITA)</span>
      </button>

      {resultMsg && (
        <span className="inline-flex items-center gap-1.5 text-xs text-[#0D47A1]">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#0D47A1]" aria-hidden="true" />
          <span>{resultMsg}</span>
        </span>
      )}
    </div>
  );
}
