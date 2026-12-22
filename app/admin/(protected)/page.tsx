import Link from 'next/link';
import { AlertTriangle, ArrowRight, CalendarClock } from 'lucide-react';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { evaluateLoanReminder, formatDateId, getWitaNow } from '@/lib/wita';
import { AdminSettings, Loan } from '@/types/database';
import { MarkOverdueButton } from '@/components/admin/MarkOverdueButton';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const supabase = createSupabaseServiceClient();

  const [{ data: settingsRow }, { data: loansRows }, { count: failedSubsCount }] =
    await Promise.all([
      supabase.from('settings').select('*').eq('id', 1).single(),
      supabase
        .from('loans')
        .select('*, book:books(id, judul, slug, penulis, lokasi_rak, stok_tersedia, stok_total)')
        .in('status', ['menunggu_verifikasi', 'disetujui', 'dipinjam', 'terlambat'])
        .order('created_at', { ascending: false }),
      supabase
        .from('form_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('status_pemrosesan', 'failed'),
    ]);

  const settings = settingsRow as AdminSettings;
  const loans = (loansRows ?? []) as Loan[];
  const witaNow = getWitaNow();

  const waitingVerification = loans.filter((l) => l.status === 'menunggu_verifikasi');
  const approvedReserved = loans.filter((l) => l.status === 'disetujui');
  const activeBorrowed = loans.filter((l) => l.status === 'dipinjam');
  const overdueLoans = loans.filter((l) => l.status === 'terlambat');

  // Hitung daftar pengingat H-3, H-2, H-1, H, dan Terlambat sesuai jam_selesai WITA
  const reminderItems = loans
    .filter((l) => l.status === 'dipinjam' || l.status === 'terlambat')
    .map((loan) => {
      const evaluation = evaluateLoanReminder(
        loan.tanggal_jatuh_tempo,
        loan.status,
        settings.jam_selesai
      );
      return { loan, evaluation };
    })
    .filter(
      (item): item is { loan: Loan; evaluation: NonNullable<typeof item.evaluation> } =>
        Boolean(item.evaluation) && item.evaluation!.category !== 'AMAN'
    )
    .sort((a, b) => a.evaluation.daysUntilDue - b.evaluation.daysUntilDue);

  // Kumpulkan peringatan pengaturan belum final
  const configWarnings: string[] = [];
  if (!settings.konfirmasi_jam_selesai) {
    configWarnings.push(
      `Jam selesai kegiatan (${settings.jam_selesai} WITA) belum dikonfirmasi sebagai batas akhir penandaan terlambat.`
    );
  }
  if (!settings.google_form_url) {
    configWarnings.push('URL Google Form peminjaman belum diisi.');
  }
  if (!settings.batas_batal_reservasi_final) {
    configWarnings.push('Kebijakan batas waktu pembatalan reservasi yang belum diambil belum difinalisasi.');
  }
  if (!settings.penanganan_libur_final) {
    configWarnings.push('Kebijakan penanganan tanggal jatuh tempo saat kegiatan libur belum difinalisasi.');
  }
  if (!settings.masa_simpan_data_final) {
    configWarnings.push('Kebijakan masa simpan & penghapusan data pribadi peminjam belum difinalisasi.');
  }
  if (!settings.kebijakan_pengajuan_ganda_final) {
    configWarnings.push('Kebijakan beberapa pengajuan menunggu untuk peminjam yang sama belum difinalisasi.');
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#90CAF9] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#0D47A1]">Dasbor Operasional Admin</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[#0B2545] sm:text-3xl">
            Ringkasan Lapak Baca
          </h1>
          <p className="mt-1 text-xs text-[#425B76] tabular-nums">
            Waktu WITA saat ini: {witaNow.dayNameId}, {formatDateId(witaNow.dateStr)} ·{' '}
            {witaNow.timeStr} WITA
          </p>
        </div>

        <MarkOverdueButton jamSelesai={settings.jam_selesai} />
      </div>

      {/* Peringatan Pengaturan Belum Lengkap / Belum Final */}
      {configWarnings.length > 0 && (
        <section className="rounded-2xl border border-[#E8B84B] bg-[#FFFFFF] p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6712]" aria-hidden="true" />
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

      {/* Peringatan Respons Form Gagal */}
      {(failedSubsCount ?? 0) > 0 && (
        <section className="rounded-2xl border border-[#B4443A]/40 bg-[#FFFFFF] p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-[#B4443A] tabular-nums">
            Ada {failedSubsCount} respons Google Form yang gagal diproses otomatis dan perlu
            diperiksa manual.
          </p>
          <Link
            href="/admin/peminjaman?tab=submissions"
            className="text-xs font-semibold text-[#B4443A] underline"
          >
            Buka Log Form & Import Manual →
          </Link>
        </section>
      )}

      {/* Kartu Metrik Utama */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link
          href="/admin/peminjaman?status=menunggu_verifikasi"
          className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-5 transition-colors hover:border-[#2196F3]"
        >
          <p className="text-xs text-[#425B76]">Menunggu Verifikasi</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#2196F3] tabular-nums">
            {waitingVerification.length}
          </p>
          <p className="mt-1 text-xs text-[#425B76]">Perlu cek stok & nomor HP</p>
        </Link>

        <Link
          href="/admin/peminjaman?status=disetujui"
          className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-5 transition-colors hover:border-[#2196F3]"
        >
          <p className="text-xs text-[#425B76]">Disetujui (Siap Diambil)</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#0D47A1] tabular-nums">
            {approvedReserved.length}
          </p>
          <p className="mt-1 text-xs text-[#425B76]">Stok sudah direservasi</p>
        </Link>

        <Link
          href="/admin/peminjaman?status=dipinjam"
          className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-5 transition-colors hover:border-[#2196F3]"
        >
          <p className="text-xs text-[#425B76]">Sedang Dipinjam</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#0B2545] tabular-nums">
            {activeBorrowed.length}
          </p>
          <p className="mt-1 text-xs text-[#425B76]">Durasi maks. 7 hari</p>
        </Link>

        <Link
          href="/admin/peminjaman?status=terlambat"
          className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-5 transition-colors hover:border-[#B4443A]"
        >
          <p className="text-xs text-[#425B76]">Terlambat / Jatuh Tempo Dekat</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#B4443A] tabular-nums">
            {overdueLoans.length} / {reminderItems.length}
          </p>
          <p className="mt-1 text-xs text-[#425B76]">Terlambat / Perlu perhatian</p>
        </Link>
      </section>

      {/* Antrean Pengingat H-3, H-2, H-1, H, dan Terlambat */}
      <section className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#90CAF9] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#0D47A1]" aria-hidden="true" />
              <h2 className="font-serif text-xl font-semibold text-[#0B2545]">
                Pengingat Jatuh Tempo (H-3, H-2, H-1, H & Terlambat)
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#425B76]">
              Dihitung berdasarkan tanggal jatuh tempo dan jam akhir kegiatan ({settings.jam_selesai}{' '}
              WITA). MVP ini tidak mengirim WhatsApp atau email otomatis.
            </p>
          </div>
          <Link
            href="/admin/peminjaman"
            className="text-xs font-semibold text-[#0D47A1] hover:underline whitespace-nowrap"
          >
            Kelola Semua Peminjaman →
          </Link>
        </div>

        {reminderItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#425B76]">
            Belum ada peminjaman aktif yang memasuki H-3, H-2, H-1, H, atau terlambat.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#90CAF9] text-xs text-[#425B76]">
                  <th className="py-2.5 pr-4 font-medium">Jendela</th>
                  <th className="py-2.5 pr-4 font-medium">Peminjam</th>
                  <th className="py-2.5 pr-4 font-medium">Buku</th>
                  <th className="py-2.5 pr-4 font-medium">Jatuh Tempo</th>
                  <th className="py-2.5 font-medium text-right">Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#90CAF9]">
                {reminderItems.map(({ loan, evaluation }) => (
                  <tr key={loan.id}>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold tabular-nums">
                      <span
                        className={
                          evaluation.category === 'TERLAMBAT'
                            ? 'text-[#B4443A]'
                            : evaluation.category === 'H' || evaluation.category === 'H-1'
                              ? 'text-[#9A6712]'
                              : 'text-[#0D47A1]'
                        }
                      >
                        {evaluation.category}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#0B2545]">{loan.nama_peminjam}</p>
                      <p className="font-mono text-xs text-[#425B76] tabular-nums">
                        {loan.no_hp_normal}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-[#0B2545]">{loan.book?.judul ?? '—'}</td>
                    <td className="py-3 pr-4 text-xs text-[#425B76] tabular-nums">
                      <span className="block font-medium text-[#0B2545]">
                        {formatDateId(loan.tanggal_jatuh_tempo)}
                      </span>
                      <span>{evaluation.label}</span>
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/admin/peminjaman?status=${loan.status}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D47A1] hover:underline"
                      >
                        <span>Proses</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Antrean Menunggu Verifikasi */}
      <section className="rounded-2xl border border-[#90CAF9] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#90CAF9] pb-4">
          <h2 className="font-serif text-xl font-semibold text-[#0B2545]">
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
          <div className="mt-4 divide-y divide-[#90CAF9]">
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
                  href="/admin/peminjaman?status=menunggu_verifikasi"
                  className="inline-flex min-h-[38px] items-center rounded-xl border border-[#90CAF9] px-3.5 text-xs font-semibold text-[#0D47A1] hover:border-[#2196F3]"
                >
                  Periksa & Putuskan
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
