'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, X } from 'lucide-react';
import type { Loan, ReturnCondition } from '@/types/loan';

type ActionType = 'approve' | 'reject' | 'cancel' | 'deliver' | 'return';

interface LoanActionButtonsProps {
  loan: Loan;
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}

export function LoanActionButtons({ loan, onSuccess, onError }: LoanActionButtonsProps) {
  const router = useRouter();
  const [activeAction, setActiveAction] = useState<ActionType | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [returnCondition, setReturnCondition] = useState<ReturnCondition>('baik');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  function openAction(type: ActionType) {
    setNoteInput('');
    setReasonInput('');
    setReturnCondition('baik');
    setLocalError(null);
    setActiveAction(type);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeAction || submitting) return;
    setSubmitting(true);
    setLocalError(null);

    let endpoint = `/api/admin/loans/${loan.id}/approve`;
    let body: Record<string, unknown> = {};

    if (activeAction === 'approve') {
      endpoint = `/api/admin/loans/${loan.id}/approve`;
      body = { note: noteInput };
    } else if (activeAction === 'reject') {
      endpoint = `/api/admin/loans/${loan.id}/reject`;
      body = { reason: reasonInput };
    } else if (activeAction === 'cancel') {
      endpoint = `/api/admin/loans/${loan.id}/cancel`;
      body = { reason: reasonInput };
    } else if (activeAction === 'deliver') {
      endpoint = `/api/admin/loans/${loan.id}/deliver`;
      body = { note: noteInput };
    } else if (activeAction === 'return') {
      endpoint = `/api/admin/loans/${loan.id}/return`;
      body = { condition: returnCondition, note: noteInput };
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? 'Gagal memproses aksi.';
        setLocalError(msg);
        onError?.(msg);
        setSubmitting(false);
        return;
      }

      setActiveAction(null);
      onSuccess?.('Status peminjaman dan stok berhasil diperbarui.');
      router.refresh();
    } catch {
      const msg = 'Gagal terhubung ke server.';
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {loan.status === 'menunggu_verifikasi' && (
          <>
            <button
              type="button"
              onClick={() => openAction('approve')}
              className="min-h-[38px] rounded-xl bg-[#0D47A1] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
            >
              Setujui &amp; Reservasi
            </button>
            <button
              type="button"
              onClick={() => openAction('reject')}
              className="min-h-[38px] rounded-xl border border-[#B4443A]/40 px-3.5 text-xs font-semibold text-[#B4443A] hover:bg-[#B4443A]/10"
            >
              Tolak
            </button>
            <button
              type="button"
              onClick={() => openAction('cancel')}
              className="min-h-[38px] rounded-xl border border-[#BBDEFB] px-3 text-xs font-medium text-[#425B76]"
            >
              Batalkan
            </button>
          </>
        )}

        {loan.status === 'disetujui' && (
          <>
            <button
              type="button"
              onClick={() => openAction('deliver')}
              className="min-h-[38px] rounded-xl bg-[#0D47A1] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
            >
              Catat Serah-Terima
            </button>
            <button
              type="button"
              onClick={() => openAction('cancel')}
              className="min-h-[38px] rounded-xl border border-[#B4443A]/40 px-3.5 text-xs font-semibold text-[#B4443A] hover:bg-[#B4443A]/10"
            >
              Batalkan Reservasi
            </button>
          </>
        )}

        {(loan.status === 'dipinjam' || loan.status === 'terlambat') && (
          <button
            type="button"
            onClick={() => openAction('return')}
            className="min-h-[38px] rounded-xl bg-[#0D47A1] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
          >
            Catat Pengembalian
          </button>
        )}
      </div>

      {activeAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6 text-left">
            <div className="flex items-center justify-between border-b border-[#BBDEFB] pb-3">
              <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
                {activeAction === 'approve' && 'Setujui Pengajuan & Reservasi Stok'}
                {activeAction === 'reject' && 'Tolak Pengajuan'}
                {activeAction === 'cancel' && 'Batalkan Pengajuan / Reservasi'}
                {activeAction === 'deliver' && 'Catat Serah-Terima Buku'}
                {activeAction === 'return' && 'Catat Pengembalian & Kondisi Buku'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveAction(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#BBDEFB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl bg-[#EEF6FD]/60 p-3 text-xs text-[#425B76]">
                <p className="font-semibold text-[#0B2545]">{loan.nama_peminjam}</p>
                <p className="mt-0.5">
                  {loan.book?.judul} · {loan.no_hp_normal}
                </p>
              </div>

              {activeAction === 'approve' && (
                <p className="text-xs leading-relaxed text-[#425B76]">
                  Menyetujui pengajuan akan mengunci transaksi database dan mengurangi{' '}
                  <strong>stok_tersedia</strong> sebanyak 1 buku sebagai reservasi. Sistem menolak
                  jika stok habis atau nomor HP masih memiliki pinjaman/reservasi aktif.
                </p>
              )}

              {activeAction === 'deliver' && (
                <p className="text-xs leading-relaxed text-[#425B76]">
                  Status akan berubah menjadi <strong>Dipinjam</strong> dengan jatuh tempo{' '}
                  <strong>7 hari kalender</strong> sejak hari ini (WITA). Stok{' '}
                  <strong>tidak</strong> dikurangi lagi karena sudah direservasi saat persetujuan.
                </p>
              )}

              {(activeAction === 'reject' || activeAction === 'cancel') && (
                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Alasan {activeAction === 'reject' ? 'Penolakan' : 'Pembatalan'} *
                  </label>
                  <textarea
                    required
                    minLength={3}
                    rows={3}
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    placeholder={
                      activeAction === 'cancel' && loan.status === 'disetujui'
                        ? 'Contoh: Peminjam tidak hadir mengambil buku; stok +1 dikembalikan.'
                        : 'Tuliskan alasan keputusan...'
                    }
                    className="mt-1 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 p-3 text-sm"
                  />
                </div>
              )}

              {activeAction === 'return' && (
                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Kondisi Buku Saat Dikembalikan *
                  </label>
                  <div className="mt-2 space-y-2 text-xs">
                    <label className="flex items-start gap-2 rounded-xl border border-[#BBDEFB] p-3 cursor-pointer">
                      <input
                        type="radio"
                        name="condition"
                        checked={returnCondition === 'baik'}
                        onChange={() => setReturnCondition('baik')}
                        className="mt-0.5 accent-[#0D47A1]"
                      />
                      <div>
                        <strong className="text-[#0B2545]">Baik</strong>
                        <p className="text-[#425B76]">
                          Status menjadi Dikembalikan dan stok tersedia bertambah +1.
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-2 rounded-xl border border-[#BBDEFB] p-3 cursor-pointer">
                      <input
                        type="radio"
                        name="condition"
                        checked={returnCondition === 'perlu_pemeriksaan'}
                        onChange={() => setReturnCondition('perlu_pemeriksaan')}
                        className="mt-0.5 accent-[#9A5D12]"
                      />
                      <div>
                        <strong className="text-[#0B2545]">Perlu Pemeriksaan / Rusak Ringan</strong>
                        <p className="text-[#425B76]">
                          Status menjadi Dikembalikan, tetapi stok tersedia belum bertambah otomatis
                          sampai pengurus memeriksa kelayakan di menu Kelola Buku.
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-2 rounded-xl border border-[#BBDEFB] p-3 cursor-pointer">
                      <input
                        type="radio"
                        name="condition"
                        checked={returnCondition === 'hilang'}
                        onChange={() => setReturnCondition('hilang')}
                        className="mt-0.5 accent-[#B4443A]"
                      />
                      <div>
                        <strong className="text-[#B4443A]">Hilang / Tidak Dapat Dipinjam</strong>
                        <p className="text-[#425B76]">
                          Tidak memakai status Dikembalikan; dicatat sebagai dibatalkan/tutup kasus
                          dan dikeluarkan dari stok total buku.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {(activeAction === 'approve' ||
                activeAction === 'deliver' ||
                activeAction === 'return') && (
                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Catatan Admin{' '}
                    {activeAction === 'return' && returnCondition !== 'baik'
                      ? '* (Wajib untuk kondisi perlu pemeriksaan/hilang)'
                      : '(Opsional)'}
                  </label>
                  <textarea
                    rows={2}
                    required={activeAction === 'return' && returnCondition !== 'baik'}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 p-2.5 text-sm"
                  />
                </div>
              )}

              {localError && (
                <p className="rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3 text-xs text-[#B4443A]">
                  {localError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#BBDEFB] pt-4">
                <button
                  type="button"
                  onClick={() => setActiveAction(null)}
                  className="min-h-[40px] rounded-xl border border-[#BBDEFB] px-4 text-xs font-medium text-[#425B76]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0D47A1] px-5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Konfirmasi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
