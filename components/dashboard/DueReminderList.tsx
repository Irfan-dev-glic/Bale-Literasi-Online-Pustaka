import Link from 'next/link';
import { ArrowRight, CalendarClock } from 'lucide-react';
import { formatDateId } from '@/lib/utils/date';
import type { ReminderQueueItem } from '@/lib/server/dashboard';

interface DueReminderListProps {
  items: ReminderQueueItem[];
  jamSelesai: string;
}

export function DueReminderList({ items, jamSelesai }: DueReminderListProps) {
  return (
    <section className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#BBDEFB] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#0D47A1]" aria-hidden="true" />
            <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
              Pengingat Jatuh Tempo (H-3, H-2, H-1, H &amp; Terlambat)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#425B76]">
            Dihitung berdasarkan tanggal jatuh tempo dan jam akhir kegiatan ({jamSelesai} WITA). MVP
            ini tidak mengirim WhatsApp atau email otomatis.
          </p>
        </div>
        <Link
          href="/admin/peminjaman"
          className="text-xs font-semibold text-[#0D47A1] hover:underline whitespace-nowrap"
        >
          Kelola Semua Peminjaman →
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#425B76]">
          Belum ada peminjaman aktif yang memasuki H-3, H-2, H-1, H, atau terlambat.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#BBDEFB] text-xs text-[#425B76]">
                <th className="py-2.5 pr-4 font-medium">Jendela</th>
                <th className="py-2.5 pr-4 font-medium">Peminjam</th>
                <th className="py-2.5 pr-4 font-medium">Buku</th>
                <th className="py-2.5 pr-4 font-medium">Jatuh Tempo</th>
                <th className="py-2.5 font-medium text-right">Tindak Lanjut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#BBDEFB]">
              {items.map(({ loan, evaluation }) => (
                <tr key={loan.id}>
                  <td className="py-3 pr-4 font-mono text-xs font-semibold tabular-nums">
                    <span
                      className={
                        evaluation.category === 'TERLAMBAT'
                          ? 'text-[#B4443A]'
                          : evaluation.category === 'H' || evaluation.category === 'H-1'
                            ? 'text-[#9A5D12]'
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
                      href={`/admin/peminjaman/${loan.id}`}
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
  );
}
