'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, FilePlus2, Loader2, RefreshCw, X } from 'lucide-react';
import type { Book } from '@/types/book';
import type { FormSubmission } from '@/types/form-submission';
import { formatDateTimeWita } from '@/lib/utils/date';

interface FormSubmissionsClientProps {
  initialSubmissions: FormSubmission[];
  books: Pick<Book, 'id' | 'judul' | 'slug' | 'stok_tersedia' | 'stok_total'>[];
}

export function FormSubmissionsClient({
  initialSubmissions,
  books,
}: FormSubmissionsClientProps) {
  const router = useRouter();
  const [importOpen, setImportOpen] = useState(false);
  const [importForm, setImportForm] = useState({
    retrySubmissionId: '',
    response_id: '',
    kode_pengajuan: '',
    nama_peminjam: '',
    no_hp: '',
    alamat: '',
    book_id: books[0]?.id ?? '',
    tanggal_rencana_kembali: '',
  });
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  function openManualImportFromSubmission(sub: FormSubmission) {
    const raw = sub.raw_payload ?? {};
    setImportForm({
      retrySubmissionId: sub.id,
      response_id: sub.id_respons_unik,
      kode_pengajuan: String(raw.kode_pengajuan ?? sub.kode_pengajuan ?? ''),
      nama_peminjam: String(raw.nama_peminjam ?? ''),
      no_hp: String(raw.no_hp ?? ''),
      alamat: String(raw.alamat ?? ''),
      book_id: books[0]?.id ?? '',
      tanggal_rencana_kembali: String(raw.tanggal_rencana_kembali ?? ''),
    });
    setFeedback(null);
    setImportOpen(true);
  }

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
      setFeedback({ type: 'ok', text: data.message ?? 'Pengajuan berhasil diproses.' });
      router.refresh();
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server.' });
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BBDEFB] pb-5">
        <div>
          <p className="text-sm font-medium text-[#0D47A1]">Integrasi Google Form</p>
          <h1 className="mt-1 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
            Respons Form &amp; Log Sinkronisasi
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setImportForm({
                retrySubmissionId: '',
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
            href="/admin/peminjaman"
            className="inline-flex min-h-[42px] items-center rounded-lg border border-[#BBDEFB] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#0D47A1] hover:border-[#0D47A1]"
          >
            Kelola Peminjaman
          </Link>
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

      <div className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#BBDEFB] bg-[#EEF6FD]/60 text-[#425B76]">
                <th className="px-4 py-3 font-medium">Waktu</th>
                <th className="px-4 py-3 font-medium">ID Respons Unik</th>
                <th className="px-4 py-3 font-medium">Sumber</th>
                <th className="px-4 py-3 font-medium">Status &amp; Pesan</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#BBDEFB]">
              {initialSubmissions.map((sub) => (
                <tr key={sub.id}>
                  <td className="px-4 py-3 tabular-nums text-[#425B76]">
                    {formatDateTimeWita(sub.created_at)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[#0B2545]">
                    {sub.id_respons_unik}
                    {sub.kode_pengajuan && (
                      <span className="block text-[11px] text-[#425B76]">
                        Kode: {sub.kode_pengajuan}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{sub.sumber}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-semibold ${
                        sub.status_pemrosesan === 'processed'
                          ? 'text-[#0D47A1]'
                          : sub.status_pemrosesan === 'failed'
                            ? 'text-[#B4443A]'
                            : 'text-[#425B76]'
                      }`}
                    >
                      {sub.status_pemrosesan}
                    </span>
                    {sub.pesan_error && (
                      <p className="mt-0.5 text-[#B4443A] max-w-md">{sub.pesan_error}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {sub.status_pemrosesan !== 'processed' ? (
                      <button
                        type="button"
                        onClick={() => openManualImportFromSubmission(sub)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#BBDEFB] px-2.5 py-1.5 font-medium text-[#0D47A1] hover:border-[#0D47A1]"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Perbaiki &amp; Proses</span>
                      </button>
                    ) : sub.loan_id ? (
                      <Link
                        href={`/admin/peminjaman/${sub.loan_id}`}
                        className="font-semibold text-[#0D47A1] hover:underline"
                      >
                        Lihat Pinjaman →
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
              {initialSubmissions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#425B76]">
                    Belum ada respons webhook atau import manual yang tercatat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
