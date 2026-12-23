import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { getDashboardSummary } from '@/lib/server/dashboard';
import { formatDateId } from '@/lib/utils/date';
import { SummaryCard } from '@/components/dashboard/SummaryCard';
import { DueReminderList } from '@/components/dashboard/DueReminderList';
import { MarkOverdueButton } from '@/components/dashboard/MarkOverdueButton';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const {
    settings,
    witaNow,
    waitingVerification,
    approvedReserved,
    activeBorrowed,
    overdueLoans,
    reminderItems,
    configWarnings,
    failedSubsCount,
  } = await getDashboardSummary();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#BBDEFB] pb-5">
        <div>
          <p className="text-sm font-medium text-[#0D47A1]">Dasbor Operasional Admin</p>
          <h1 className="mt-1 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
            Ringkasan Lapak Baca
          </h1>
          <p className="mt-1 text-xs text-[#425B76] tabular-nums">
            Waktu WITA saat ini: {witaNow.dayNameId}, {formatDateId(witaNow.dateStr)} ·{' '}
            {witaNow.timeStr} WITA
          </p>
        </div>

        <MarkOverdueButton jamSelesai={settings.jam_selesai} />
      </div>

      {configWarnings.length > 0 && (
        <section className="rounded-xl border border-[#E8B84B] bg-[#FFFFFF] p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A5D12]" aria-hidden="true" />
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#0B2545]">
                  Peringatan: Ada {configWarnings.length} pengaturan/kebijakan yang belum final
                </h2>
                <Link
                  href="/admin/pengaturan"
                  className="text-xs font-semibold text-[#0D47A1] hover:underline"
                >
                  Lengkapi di Pengaturan →
                </Link>
              </div>
              <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-[#425B76]">
                {configWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {failedSubsCount > 0 && (
        <section className="rounded-xl border border-[#B4443A]/40 bg-[#FFFFFF] p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-[#B4443A] tabular-nums">
            Ada {failedSubsCount} respons Google Form yang gagal diproses otomatis dan perlu
            diperiksa manual.
          </p>
          <Link
            href="/admin/respons-form"
            className="text-xs font-semibold text-[#B4443A] underline"
          >
            Buka Log Form &amp; Import Manual →
          </Link>
        </section>
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard
          href="/admin/peminjaman?status=menunggu_verifikasi"
          label="Menunggu Verifikasi"
          value={waitingVerification.length}
          hint="Perlu cek stok & nomor HP"
          tone="blue"
        />
        <SummaryCard
          href="/admin/peminjaman?status=disetujui"
          label="Disetujui (Siap Diambil)"
          value={approvedReserved.length}
          hint="Stok sudah direservasi"
          tone="blue"
        />
        <SummaryCard
          href="/admin/peminjaman?status=dipinjam"
          label="Sedang Dipinjam"
          value={activeBorrowed.length}
          hint="Durasi maks. 7 hari"
          tone="navy"
        />
        <SummaryCard
          href="/admin/peminjaman?status=terlambat"
          label="Terlambat / Jatuh Tempo Dekat"
          value={`${overdueLoans.length} / ${reminderItems.length}`}
          hint="Terlambat / Perlu perhatian"
          tone="red"
        />
      </section>

      <DueReminderList items={reminderItems} jamSelesai={settings.jam_selesai} />

      <section className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#BBDEFB] pb-4">
          <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
            Pengajuan Menunggu Verifikasi ({waitingVerification.length})
          </h2>
          <Link
            href="/admin/peminjaman?status=menunggu_verifikasi"
            className="text-xs font-semibold text-[#0D47A1] hover:underline"
          >
            Lihat semua →
          </Link>
        </div>

        {waitingVerification.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#425B76]">
            Tidak ada pengajuan baru yang menunggu verifikasi saat ini.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#BBDEFB]">
            {waitingVerification.slice(0, 6).map((loan) => (
              <div
                key={loan.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[#0B2545]">
                    {loan.nama_peminjam}{' '}
                    <span className="font-mono text-xs text-[#425B76]">({loan.kode_pengajuan})</span>
                  </p>
                  <p className="text-xs text-[#425B76]">
                    {loan.book?.judul ?? 'Buku tidak terhubung'} · Stok tersedia:{' '}
                    <strong className="tabular-nums">{loan.book?.stok_tersedia ?? 0}</strong>
                  </p>
                </div>
                <Link
                  href={`/admin/peminjaman/${loan.id}`}
                  className="inline-flex min-h-[38px] items-center rounded-xl border border-[#BBDEFB] px-3.5 text-xs font-semibold text-[#0D47A1] hover:border-[#0D47A1]"
                >
                  Periksa &amp; Putuskan
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
