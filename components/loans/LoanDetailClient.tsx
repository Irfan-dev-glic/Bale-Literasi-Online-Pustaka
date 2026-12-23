'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle2, History } from 'lucide-react';
import type { Loan, LoanEvent } from '@/types/loan';
import { evaluateLoanReminder, formatDateId, formatDateTimeWita } from '@/lib/utils/date';
import { LoanStatusBadge } from '@/components/loans/LoanStatusBadge';
import { LoanActionButtons } from '@/components/loans/LoanActionButtons';

interface LoanDetailClientProps {
  loan: Loan;
  events: LoanEvent[];
  jamSelesai: string;
}

export function LoanDetailClient({ loan, events, jamSelesai }: LoanDetailClientProps) {
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const reminder = evaluateLoanReminder(loan.tanggal_jatuh_tempo, loan.status, jamSelesai);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#BBDEFB] pb-5">
        <Link
          href="/admin/peminjaman"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D47A1] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kembali ke Daftar Peminjaman</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <LoanStatusBadge status={loan.status} />
              <span aria-hidden="true" className="text-[#BBDEFB]">
                ·
              </span>
              <code className="font-mono font-medium text-[#0B2545]">{loan.kode_pengajuan}</code>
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
            <h1 className="mt-1.5 font-serif text-2xl font-bold text-[#0B2545] sm:text-3xl">
              {loan.book?.judul ?? 'Buku tidak ditemukan'}
            </h1>
            <p className="mt-1 text-xs text-[#425B76] tabular-nums">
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
      </div>

      {feedback && (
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

      <section className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6">
        <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545] border-b border-[#BBDEFB] pb-3">
          Detail Peminjam &amp; Jadwal
        </h2>
        <dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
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
          <p className="mt-4 rounded-xl bg-[#EEF6FD]/60 px-3 py-2 text-xs text-[#0B2545]">
            <strong>Catatan Admin:</strong> {loan.catatan_admin}
          </p>
        )}
      </section>

      <section className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6">
        <div className="flex items-center gap-2 border-b border-[#BBDEFB] pb-3">
          <History className="h-4 w-4 text-[#0D47A1]" aria-hidden="true" />
          <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
            Riwayat Transaksi ({events.length})
          </h2>
        </div>

        {events.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#425B76]">Belum ada riwayat tercatat.</p>
        ) : (
          <ul className="mt-4 space-y-2.5 text-xs text-[#425B76]">
            {events.map((ev) => (
              <li key={ev.id} className="flex flex-wrap gap-x-2 border-b border-[#DCECFB] pb-2 last:border-b-0">
                <span className="font-mono text-[11px] text-[#0B2545] tabular-nums">
                  {formatDateTimeWita(ev.created_at)}
                </span>
                <span className="font-semibold text-[#0D47A1]">{ev.jenis_peristiwa}</span>
                <span>— {ev.keterangan}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
