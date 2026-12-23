'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FilePlus2,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import type { Book } from '@/types/book';
import type { Loan } from '@/types/loan';
import { evaluateLoanReminder, formatDateId, formatDateTimeWita } from '@/lib/utils/date';
import { LoanStatusBadge } from '@/components/loans/LoanStatusBadge';
import { LoanActionButtons } from '@/components/loans/LoanActionButtons';

interface LoanTableProps {
  initialLoans: Loan[];
  books: Pick<Book, 'id' | 'judul' | 'slug' | 'stok_tersedia' | 'stok_total'>[];
  jamSelesai: string;
  initialStatusFilter?: string;
}

export function LoanTable({
  initialLoans,
  books,
  jamSelesai,
  initialStatusFilter = 'semua',
}: LoanTableProps) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter || 'semua');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importForm, setImportForm] = useState({
    response_id: '',
    kode_pengajuan: '',
    nama_peminjam: '',
    no_hp: '',
    alamat: '',
    book_id: books[0]?.id ?? '',
    tanggal_rencana_kembali: '',
  });
  const [importing, setImporting] = useState(false);

  const filteredLoans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialLoans.filter((loan) => {
      if (statusFilter !== 'semua' && loan.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${loan.kode_pengajuan} ${loan.nama_peminjam} ${loan.no_hp_normal} ${loan.no_hp_raw} ${loan.book?.judul ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialLoans, statusFilter, search]);

  async function handleManualImportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (importing) return;
    setImporting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/form-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(importForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Gagal mengimpor pengajuan.' });
        setImporting(false);
        return;
      }

      setImportOpen(false);
      setFeedback({ type: 'ok', text: data.message ?? 'Pengajuan berhasil diimpor.' });
      router.refresh();
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server.' });
    } finally {
      setImporting(false);
    }
  }

  const filterButtons: { id: string; label: string }[] = [
    { id: 'semua', label: 'Semua' },
    { id: 'menunggu_verifikasi', label: 'Menunggu Verifikasi' },
    { id: 'disetujui', label: 'Disetujui' },
    { id: 'dipinjam', label: 'Dipinjam' },
    { id: 'terlambat', label: 'Terlambat' },
    { id: 'dikembalikan', label: 'Dikembalikan' },
    { id: 'ditolak', label: 'Ditolak' },
    { id: 'dibatalkan', label: 'Dibatalkan' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BBDEFB] pb-5">
        <div>
          <p className="text-sm font-medium text-[#0D47A1]">Sirkulasi &amp; Verifikasi</p>
          <h1 className="mt-1 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
            Kelola Peminjaman
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setImportForm({
                response_id: '',
                kode_pengajuan: '',
                nama_peminjam: '',
                no_hp: '',
                alamat: '',
                book_id: books[0]?.id ?? '',
                tanggal_rencana_kembali: '',
              });
              setFeedback(null);
              setImportOpen(true);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0D47A1] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>Import Manual</span>
          </button>

          <Link
            href="/admin/respons-form"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#BBDEFB] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#0D47A1] hover:border-[#0D47A1]"
          >
            <span>Lihat Respons Form</span>
          </Link>

          {/* Use a native download; this endpoint returns a CSV attachment. */}
          <a
            href="/api/admin/loans/export"
            download
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#BBDEFB] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#0D47A1] hover:border-[#0D47A1]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </a>
        </div>
      </div>

      {feedback && !importOpen && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-[#0D47A1]/40 bg-[#FFFFFF] text-[#0D47A1]'
              : 'border-[#B4443A]/40 bg-[#B4443A]/10 text-[#B4443A]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D47A1]" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-4 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#425B76]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode pengajuan, nama peminjam, nomor HP, atau judul buku..."
            className="h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 pl-10 pr-4 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setStatusFilter(btn.id)}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === btn.id
                  ? 'bg-[#0D47A1] text-[#FFFFFF]'
                  : 'border border-[#BBDEFB] bg-[#EEF6FD]/50 text-[#425B76] hover:text-[#0D47A1]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {filteredLoans.length === 0 ? (
        <div className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-8 text-center text-sm text-[#425B76]">
          Tidak ada data peminjaman pada filter ini.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredLoans.map((loan) => {
            const reminder = evaluateLoanReminder(
              loan.tanggal_jatuh_tempo,
              loan.status,
              jamSelesai
            );

            return (
              <article
                key={loan.id}
                className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#BBDEFB] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <LoanStatusBadge status={loan.status} />
                      <span aria-hidden="true" className="text-[#BBDEFB]">
                        ·
                      </span>
                      <code className="font-mono font-medium text-[#0B2545]">
                        {loan.kode_pengajuan}
                      </code>
                      {reminder && reminder.category !== 'AMAN' && (
                        <>
                          <span aria-hidden="true" className="text-[#BBDEFB]">
                            ·
                          </span>
                          <span className="font-mono font-semibold text-[#B4443A]">
                            {reminder.category}: {reminder.label}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-1.5 font-serif text-lg font-semibold text-[#0B2545]">
                      {loan.book?.judul ?? 'Buku tidak ditemukan'}
                    </h2>
                    <p className="text-xs text-[#425B76] tabular-nums">
                      {loan.book?.lokasi_rak ?? '—'} · Stok buku saat ini:{' '}
                      <strong className="text-[#0B2545]">
                        {loan.book?.stok_tersedia ?? 0}/{loan.book?.stok_total ?? 0}
                      </strong>
                    </p>
                  </div>

                  <LoanActionButtons
                    loan={loan}
                    onSuccess={(text) => setFeedback({ type: 'ok', text })}
                    onError={(text) => setFeedback({ type: 'err', text })}
                  />
                </div>

                <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-[#425B76]">Peminjam</dt>
                    <dd className="mt-0.5 font-medium text-[#0B2545]">{loan.nama_peminjam}</dd>
                  </div>
                  <div>
                    <dt className="text-[#425B76]">Nomor HP (Ternormalisasi)</dt>
                    <dd className="mt-0.5 font-mono text-[#0B2545] tabular-nums">
                      {loan.no_hp_normal}{' '}
                      <span className="text-[#425B76]">({loan.no_hp_raw})</span>
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[#425B76]">Alamat Rumah/Kos</dt>
                    <dd className="mt-0.5 text-[#0B2545]">{loan.alamat}</dd>
                  </div>

                  <div>
                    <dt className="text-[#425B76]">Rencana Kembali (Isian Form)</dt>
                    <dd className="mt-0.5 text-[#0B2545] tabular-nums">
                      {formatDateId(loan.tanggal_rencana_kembali)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#425B76]">Tanggal Serah-Terima</dt>
                    <dd className="mt-0.5 text-[#0B2545] tabular-nums">
                      {formatDateTimeWita(loan.tanggal_serah_terima)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#425B76]">Jatuh Tempo (7 Hari)</dt>
                    <dd className="mt-0.5 font-semibold text-[#0B2545] tabular-nums">
                      {formatDateId(loan.tanggal_jatuh_tempo)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#425B76]">Kembali Aktual &amp; Kondisi</dt>
                    <dd className="mt-0.5 text-[#0B2545] tabular-nums">
                      {loan.tanggal_kembali_aktual
                        ? `${formatDateTimeWita(loan.tanggal_kembali_aktual)} (${loan.kondisi_kembali ?? '-'})`
                        : '—'}
                    </dd>
                  </div>
                </dl>

                {loan.catatan_admin && (
                  <p className="mt-3 rounded-xl bg-[#EEF6FD]/60 px-3 py-2 text-xs text-[#0B2545]">
                    <strong>Catatan Admin:</strong> {loan.catatan_admin}
                  </p>
                )}

                <div className="mt-3 pt-2">
                  <Link
                    href={`/admin/peminjaman/${loan.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D47A1] hover:underline"
                  >
                    <span>Lihat detail &amp; riwayat transaksi</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {importOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Import Manual Pengajuan"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between border-b border-[#BBDEFB] pb-3">
              <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
                Import Manual Respons Google Form
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#BBDEFB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleManualImportSubmit} className="mt-4 space-y-3 text-sm">
              <p className="text-xs text-[#425B76]">
                Gunakan formulir ini bila webhook Apps Script gagal terkirim atau perlu menyalin
                baris dari Google Sheet secara manual. Data akan masuk dengan status{' '}
                <strong>menunggu_verifikasi</strong>.
              </p>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">
                  ID Respons Unik (Opsional — isi jika menyalin dari Sheet untuk cegah duplikasi)
                </label>
                <input
                  value={importForm.response_id}
                  onChange={(e) => setImportForm({ ...importForm, response_id: e.target.value })}
                  placeholder="Otomatis dibuat jika dikosongkan"
                  className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">Kode Pengajuan *</label>
                <input
                  required
                  value={importForm.kode_pengajuan}
                  onChange={(e) =>
                    setImportForm({ ...importForm, kode_pengajuan: e.target.value })
                  }
                  placeholder="BL-2612-ABCD"
                  className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">Buku *</label>
                <select
                  required
                  value={importForm.book_id}
                  onChange={(e) => setImportForm({ ...importForm, book_id: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.judul} (Tersedia: {b.stok_tersedia}/{b.stok_total})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">Nama Peminjam *</label>
                <input
                  required
                  value={importForm.nama_peminjam}
                  onChange={(e) =>
                    setImportForm({ ...importForm, nama_peminjam: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">Nomor HP *</label>
                <input
                  required
                  value={importForm.no_hp}
                  onChange={(e) => setImportForm({ ...importForm, no_hp: e.target.value })}
                  placeholder="081234567890"
                  className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">Alamat *</label>
                <textarea
                  required
                  rows={2}
                  value={importForm.alamat}
                  onChange={(e) => setImportForm({ ...importForm, alamat: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">
                  Tanggal Rencana Kembali (Opsional)
                </label>
                <input
                  type="date"
                  value={importForm.tanggal_rencana_kembali}
                  onChange={(e) =>
                    setImportForm({ ...importForm, tanggal_rencana_kembali: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                />
              </div>

              {feedback && feedback.type === 'err' && (
                <p className="rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3 text-xs text-[#B4443A]">
                  {feedback.text}
                </p>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#BBDEFB] pt-4">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="min-h-[40px] rounded-xl border border-[#BBDEFB] px-4 text-xs font-medium text-[#425B76]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0D47A1] px-5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0] disabled:opacity-60"
                >
                  {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Impor Pengajuan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
