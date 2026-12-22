'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FilePlus2,
  History,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  Book,
  FormSubmission,
  Loan,
  LoanEvent,
  LoanStatus,
  ReturnCondition,
} from '@/types/database';
import { evaluateLoanReminder, formatDateId, formatDateTimeWita } from '@/lib/wita';

interface AdminLoansClientProps {
  initialLoans: Loan[];
  initialEvents: LoanEvent[];
  initialSubmissions: FormSubmission[];
  books: Pick<Book, 'id' | 'judul' | 'slug' | 'stok_tersedia' | 'stok_total'>[];
  jamSelesai: string;
  initialStatusFilter?: string;
  initialTab?: string;
}

const STATUS_LABELS: Record<LoanStatus, string> = {
  menunggu_verifikasi: 'Menunggu Verifikasi',
  disetujui: 'Disetujui (Reservasi)',
  dipinjam: 'Dipinjam',
  terlambat: 'Terlambat',
  dikembalikan: 'Dikembalikan',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
};

const STATUS_CLASSES: Record<LoanStatus, string> = {
  menunggu_verifikasi: 'text-[#2196F3]',
  disetujui: 'text-[#0D47A1]',
  dipinjam: 'text-[#0B2545]',
  terlambat: 'text-[#B4443A]',
  dikembalikan: 'text-[#1B5E20]',
  ditolak: 'text-[#425B76]',
  dibatalkan: 'text-[#425B76]',
};

type ActionModalState =
  | { type: 'approve'; loan: Loan }
  | { type: 'reject'; loan: Loan }
  | { type: 'cancel'; loan: Loan }
  | { type: 'handover'; loan: Loan }
  | { type: 'return'; loan: Loan }
  | null;

export function AdminLoansClient({
  initialLoans,
  initialEvents,
  initialSubmissions,
  books,
  jamSelesai,
  initialStatusFilter = 'semua',
  initialTab = 'loans',
}: AdminLoansClientProps) {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<'loans' | 'submissions'>(
    initialTab === 'submissions' ? 'submissions' : 'loans'
  );
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter || 'semua');
  const [search, setSearch] = useState('');
  const [expandedEventsId, setExpandedEventsId] = useState<string | null>(null);

  const [actionModal, setActionModal] = useState<ActionModalState>(null);
  const [noteInput, setNoteInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [returnCondition, setReturnCondition] = useState<ReturnCondition>('baik');
  const [submittingAction, setSubmittingAction] = useState(false);

  // Manual Import Modal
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

  const eventsByLoan = useMemo(() => {
    const map = new Map<string, LoanEvent[]>();
    initialEvents.forEach((ev) => {
      const list = map.get(ev.loan_id) ?? [];
      list.push(ev);
      map.set(ev.loan_id, list);
    });
    return map;
  }, [initialEvents]);

  const filteredLoans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialLoans.filter((loan) => {
      if (statusFilter !== 'semua' && loan.status !== statusFilter) return false;
      if (q) {
        const hay = `${loan.kode_pengajuan} ${loan.nama_peminjam} ${loan.no_hp_normal} ${loan.no_hp_raw} ${loan.book?.judul ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialLoans, statusFilter, search]);

  function openAction(modal: ActionModalState) {
    setNoteInput('');
    setReasonInput('');
    setReturnCondition('baik');
    setFeedback(null);
    setActionModal(modal);
  }

  async function submitLoanAction(e: React.FormEvent) {
    e.preventDefault();
    if (!actionModal || submittingAction) return;
    setSubmittingAction(true);
    setFeedback(null);

    let body: Record<string, unknown> = {};
    if (actionModal.type === 'approve') {
      body = { action: 'approve', note: noteInput };
    } else if (actionModal.type === 'reject') {
      body = { action: 'reject', reason: reasonInput };
    } else if (actionModal.type === 'cancel') {
      body = { action: 'cancel', reason: reasonInput };
    } else if (actionModal.type === 'handover') {
      body = { action: 'handover', note: noteInput };
    } else if (actionModal.type === 'return') {
      body = { action: 'return', condition: returnCondition, note: noteInput };
    }

    try {
      const res = await fetch(`/api/admin/loans/${actionModal.loan.id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Gagal memproses aksi.' });
        setSubmittingAction(false);
        return;
      }

      setActionModal(null);
      setFeedback({ type: 'ok', text: 'Status peminjaman dan stok berhasil diperbarui.' });
      router.refresh();
    } catch {
      setFeedback({ type: 'err', text: 'Gagal terhubung ke server.' });
    } finally {
      setSubmittingAction(false);
    }
  }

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
      const res = await fetch('/api/admin/submissions/import', {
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
      setActiveTab('loans');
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#90CAF9] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#0D47A1]">Sirkulasi & Verifikasi</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[#0B2545] sm:text-3xl">
            Kelola Peminjaman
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
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0D47A1] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>Import Manual</span>
          </button>

          <a
            href="/api/admin/loans/export"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#90CAF9] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#0D47A1] hover:border-[#2196F3]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </a>
        </div>
      </div>

      {/* Tab Utama */}
      <div className="flex items-center gap-2 border-b border-[#90CAF9] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('loans')}
          className={`min-h-[38px] rounded-xl px-4 text-xs font-semibold transition-colors ${
            activeTab === 'loans'
              ? 'bg-[#0D47A1] text-[#FFFFFF]'
              : 'border border-[#90CAF9] bg-[#FFFFFF] text-[#425B76]'
          }`}
        >
          Daftar Peminjaman ({initialLoans.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`min-h-[38px] rounded-xl px-4 text-xs font-semibold transition-colors ${
            activeTab === 'submissions'
              ? 'bg-[#0D47A1] text-[#FFFFFF]'
              : 'border border-[#90CAF9] bg-[#FFFFFF] text-[#425B76]'
          }`}
        >
          Log Webhook & Form ({initialSubmissions.length})
        </button>
      </div>

      {feedback && !actionModal && !importOpen && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-[#2196F3]/40 bg-[#FFFFFF] text-[#0D47A1]'
              : 'border-[#B4443A]/40 bg-[#B4443A]/10 text-[#B4443A]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3]" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {activeTab === 'loans' ? (
        <div className="space-y-4">
          {/* Pencarian & Filter Status */}
          <div className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-4 space-y-3">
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
                className="h-10 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 pl-10 pr-4 text-sm"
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
                      ? 'bg-[#2196F3] text-[#FFFFFF]'
                      : 'border border-[#90CAF9] bg-[#E3F2FD]/50 text-[#425B76] hover:text-[#0D47A1]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Daftar Kartu Peminjaman */}
          {filteredLoans.length === 0 ? (
            <div className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-8 text-center text-sm text-[#425B76]">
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
                const events = eventsByLoan.get(loan.id) ?? [];
                const isExpanded = expandedEventsId === loan.id;

                return (
                  <article
                    key={loan.id}
                    className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#90CAF9] pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`font-semibold ${STATUS_CLASSES[loan.status]}`}>
                            {STATUS_LABELS[loan.status]}
                          </span>
                          <span aria-hidden="true" className="text-[#90CAF9]">
                            ·
                          </span>
                          <code className="font-mono font-medium text-[#0B2545]">
                            {loan.kode_pengajuan}
                          </code>
                          {reminder && reminder.category !== 'AMAN' && (
                            <>
                              <span aria-hidden="true" className="text-[#90CAF9]">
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

                      {/* Tombol Aksi Kontekstual */}
                      <div className="flex flex-wrap gap-2">
                        {loan.status === 'menunggu_verifikasi' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openAction({ type: 'approve', loan })}
                              className="min-h-[38px] rounded-xl bg-[#0D47A1] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
                            >
                              Setujui & Reservasi
                            </button>
                            <button
                              type="button"
                              onClick={() => openAction({ type: 'reject', loan })}
                              className="min-h-[38px] rounded-xl border border-[#B4443A]/40 px-3.5 text-xs font-semibold text-[#B4443A] hover:bg-[#B4443A]/10"
                            >
                              Tolak
                            </button>
                            <button
                              type="button"
                              onClick={() => openAction({ type: 'cancel', loan })}
                              className="min-h-[38px] rounded-xl border border-[#90CAF9] px-3 text-xs font-medium text-[#425B76]"
                            >
                              Batalkan
                            </button>
                          </>
                        )}

                        {loan.status === 'disetujui' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openAction({ type: 'handover', loan })}
                              className="min-h-[38px] rounded-xl bg-[#0D47A1] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
                            >
                              Catat Serah-Terima
                            </button>
                            <button
                              type="button"
                              onClick={() => openAction({ type: 'cancel', loan })}
                              className="min-h-[38px] rounded-xl border border-[#B4443A]/40 px-3.5 text-xs font-semibold text-[#B4443A] hover:bg-[#B4443A]/10"
                            >
                              Batalkan Reservasi
                            </button>
                          </>
                        )}

                        {(loan.status === 'dipinjam' || loan.status === 'terlambat') && (
                          <button
                            type="button"
                            onClick={() => openAction({ type: 'return', loan })}
                            className="min-h-[38px] rounded-xl bg-[#2196F3] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1976D2]"
                          >
                            Catat Pengembalian
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Detail Peminjam (Khusus Admin) */}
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
                        <dt className="text-[#425B76]">Kembali Aktual & Kondisi</dt>
                        <dd className="mt-0.5 text-[#0B2545] tabular-nums">
                          {loan.tanggal_kembali_aktual
                            ? `${formatDateTimeWita(loan.tanggal_kembali_aktual)} (${loan.kondisi_kembali ?? '-'})`
                            : '—'}
                        </dd>
                      </div>
                    </dl>

                    {loan.catatan_admin && (
                      <p className="mt-3 rounded-xl bg-[#E3F2FD]/60 px-3 py-2 text-xs text-[#0B2545]">
                        <strong>Catatan Admin:</strong> {loan.catatan_admin}
                      </p>
                    )}

                    {/* Riwayat Peristiwa */}
                    <div className="mt-3 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEventsId(isExpanded ? null : loan.id)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#425B76] hover:text-[#0D47A1]"
                      >
                        <History className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isExpanded ? 'Sembunyikan' : 'Lihat'} riwayat transaksi ({events.length})
                        </span>
                      </button>

                      {isExpanded && events.length > 0 && (
                        <ul className="mt-2.5 space-y-1.5 border-t border-[#90CAF9] pt-2.5 text-xs text-[#425B76]">
                          {events.map((ev) => (
                            <li key={ev.id} className="flex flex-wrap gap-x-2">
                              <span className="font-mono text-[11px] text-[#0B2545] tabular-nums">
                                {formatDateTimeWita(ev.created_at)}
                              </span>
                              <span className="font-semibold text-[#0D47A1]">
                                {ev.jenis_peristiwa}
                              </span>
                              <span>— {ev.keterangan}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Tab Log Webhook & Form Submissions */
        <div className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#90CAF9] bg-[#E3F2FD]/60 text-[#425B76]">
                  <th className="px-4 py-3 font-medium">Waktu</th>
                  <th className="px-4 py-3 font-medium">ID Respons Unik</th>
                  <th className="px-4 py-3 font-medium">Sumber</th>
                  <th className="px-4 py-3 font-medium">Status & Pesan</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#90CAF9]">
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
                      {sub.status_pemrosesan !== 'processed' && (
                        <button
                          type="button"
                          onClick={() => openManualImportFromSubmission(sub)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#90CAF9] px-2.5 py-1.5 font-medium text-[#0D47A1] hover:border-[#2196F3]"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Perbaiki & Proses</span>
                        </button>
                      )}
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
      )}

      {/* Modal Aksi Peminjaman */}
      {actionModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between border-b border-[#90CAF9] pb-3">
              <h2 className="font-serif text-lg font-semibold text-[#0B2545]">
                {actionModal.type === 'approve' && 'Setujui Pengajuan & Reservasi Stok'}
                {actionModal.type === 'reject' && 'Tolak Pengajuan'}
                {actionModal.type === 'cancel' && 'Batalkan Pengajuan / Reservasi'}
                {actionModal.type === 'handover' && 'Catat Serah-Terima Buku'}
                {actionModal.type === 'return' && 'Catat Pengembalian & Kondisi Buku'}
              </h2>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#90CAF9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitLoanAction} className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl bg-[#E3F2FD]/60 p-3 text-xs text-[#425B76]">
                <p className="font-semibold text-[#0B2545]">{actionModal.loan.nama_peminjam}</p>
                <p className="mt-0.5">
                  {actionModal.loan.book?.judul} · {actionModal.loan.no_hp_normal}
                </p>
              </div>

              {actionModal.type === 'approve' && (
                <p className="text-xs leading-relaxed text-[#425B76]">
                  Menyetujui pengajuan akan mengunci transaksi database dan mengurangi{' '}
                  <strong>stok_tersedia</strong> sebanyak 1 buku sebagai reservasi. Sistem menolak
                  jika stok habis atau nomor HP masih memiliki pinjaman/reservasi aktif.
                </p>
              )}

              {actionModal.type === 'handover' && (
                <p className="text-xs leading-relaxed text-[#425B76]">
                  Status akan berubah menjadi <strong>Dipinjam</strong> dengan jatuh tempo{' '}
                  <strong>7 hari kalender</strong> sejak hari ini (WITA). Stok{' '}
                  <strong>tidak</strong> dikurangi lagi karena sudah direservasi saat persetujuan.
                </p>
              )}

              {(actionModal.type === 'reject' || actionModal.type === 'cancel') && (
                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Alasan {actionModal.type === 'reject' ? 'Penolakan' : 'Pembatalan'} *
                  </label>
                  <textarea
                    required
                    minLength={3}
                    rows={3}
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    placeholder={
                      actionModal.type === 'cancel' && actionModal.loan.status === 'disetujui'
                        ? 'Contoh: Peminjam tidak hadir mengambil buku; stok +1 dikembalikan.'
                        : 'Tuliskan alasan keputusan...'
                    }
                    className="mt-1 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 p-3 text-sm"
                  />
                </div>
              )}

              {actionModal.type === 'return' && (
                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Kondisi Buku Saat Dikembalikan *
                  </label>
                  <div className="mt-2 space-y-2 text-xs">
                    <label className="flex items-start gap-2 rounded-xl border border-[#90CAF9] p-3 cursor-pointer">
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

                    <label className="flex items-start gap-2 rounded-xl border border-[#90CAF9] p-3 cursor-pointer">
                      <input
                        type="radio"
                        name="condition"
                        checked={returnCondition === 'perlu_pemeriksaan'}
                        onChange={() => setReturnCondition('perlu_pemeriksaan')}
                        className="mt-0.5 accent-[#9A6712]"
                      />
                      <div>
                        <strong className="text-[#0B2545]">Perlu Pemeriksaan / Rusak Ringan</strong>
                        <p className="text-[#425B76]">
                          Status menjadi Dikembalikan, tetapi stok tersedia belum bertambah otomatis
                          sampai pengurus memeriksa kelayakan di menu Kelola Buku.
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-2 rounded-xl border border-[#90CAF9] p-3 cursor-pointer">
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

              {(actionModal.type === 'approve' ||
                actionModal.type === 'handover' ||
                actionModal.type === 'return') && (
                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Catatan Admin{' '}
                    {actionModal.type === 'return' && returnCondition !== 'baik'
                      ? '* (Wajib untuk kondisi perlu pemeriksaan/hilang)'
                      : '(Opsional)'}
                  </label>
                  <textarea
                    rows={2}
                    required={actionModal.type === 'return' && returnCondition !== 'baik'}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 p-2.5 text-sm"
                  />
                </div>
              )}

              {feedback && feedback.type === 'err' && (
                <p className="rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3 text-xs text-[#B4443A]">
                  {feedback.text}
                </p>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#90CAF9] pt-4">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="min-h-[40px] rounded-xl border border-[#90CAF9] px-4 text-xs font-medium text-[#425B76]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0D47A1] px-5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0] disabled:opacity-60"
                >
                  {submittingAction && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Konfirmasi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Import Manual Fallback */}
      {importOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Import Manual Pengajuan"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between border-b border-[#90CAF9] pb-3">
              <h2 className="font-serif text-lg font-semibold text-[#0B2545]">
                Import Manual Respons Google Form
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#90CAF9]"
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
                  className="mt-1 h-10 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 px-3 text-xs font-mono"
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
                  className="mt-1 h-10 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 px-3 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">Buku *</label>
                <select
                  required
                  value={importForm.book_id}
                  onChange={(e) => setImportForm({ ...importForm, book_id: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 px-3 text-sm"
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
                  className="mt-1 h-10 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">Nomor HP *</label>
                <input
                  required
                  value={importForm.no_hp}
                  onChange={(e) => setImportForm({ ...importForm, no_hp: e.target.value })}
                  placeholder="081234567890"
                  className="mt-1 h-10 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 px-3 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B2545]">Alamat *</label>
                <textarea
                  required
                  rows={2}
                  value={importForm.alamat}
                  onChange={(e) => setImportForm({ ...importForm, alamat: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 p-2.5 text-sm"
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
                  className="mt-1 h-10 w-full rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 px-3 text-sm"
                />
              </div>

              {feedback && feedback.type === 'err' && (
                <p className="rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3 text-xs text-[#B4443A]">
                  {feedback.text}
                </p>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#90CAF9] pt-4">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="min-h-[40px] rounded-xl border border-[#90CAF9] px-4 text-xs font-medium text-[#425B76]"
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
