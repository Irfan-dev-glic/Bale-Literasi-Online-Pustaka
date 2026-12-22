'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

interface CopyCodePanelProps {
  kode: string;
  googleFormUrl: string;
  bookTitle: string;
}

export function CopyCodePanel({ kode, googleFormUrl, bookTitle }: CopyCodePanelProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(kode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback tidak tersedia di browser tertentu
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/65 p-5">
        <p className="text-xs font-medium text-[#425B76]">Kode Pengajuan Sementara</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <code className="font-mono text-2xl font-semibold tracking-wider text-[#0D47A1] tabular-nums">
            {kode}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#90CAF9] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0D47A1] transition-colors hover:border-[#2196F3]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#2196F3]" aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Salin Kode</span>
              </>
            )}
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#425B76]">
          Salin dan masukkan kode ini pada kolom <strong>Kode Pengajuan</strong> di Google Form
          untuk buku <em>{bookTitle}</em>.
        </p>
      </div>

      {googleFormUrl ? (
        <a
          href={googleFormUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0D47A1] px-6 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1565C0]"
        >
          <span>Lanjut Isi Google Form Peminjaman</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      ) : (
        <div className="rounded-xl border border-[#E8B84B] bg-[#E8B84B]/10 p-4 text-sm text-[#0B2545]">
          <p className="font-semibold">Tautan Google Form belum dikonfigurasi oleh admin</p>
          <p className="mt-1 text-xs leading-relaxed text-[#425B76]">
            Pengurus Bale Literasi perlu mengisi URL Google Form di halaman{' '}
            <span className="font-medium text-[#0B2545]">/admin/pengaturan</span> agar tombol formulir
            aktif.
          </p>
        </div>
      )}
    </div>
  );
}
