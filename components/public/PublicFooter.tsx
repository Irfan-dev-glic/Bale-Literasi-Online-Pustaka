import Link from 'next/link';
import { PublicSettings } from '@/types/database';

export function PublicFooter({ settings }: { settings: PublicSettings }) {
  const days = settings.hari_kegiatan?.join('–') || 'Sabtu–Minggu';

  return (
    <footer className="mt-10 border-t border-[#90CAF9] bg-[#F0F7FF] text-[#0B2545]">
      <div className="mx-auto max-w-[1180px] px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <p className="font-serif text-base font-bold text-[#0B2545]">
              Lapak Baca by Bale Literasi
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#425B76]">
              {settings.alamat_komunitas}
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0D47A1]">Jelajahi</p>
            <ul className="mt-2.5 space-y-1.5 text-xs">
              <li>
                <Link href="/" className="text-[#425B76] hover:text-[#0D47A1] hover:underline">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/katalog" className="text-[#425B76] hover:text-[#0D47A1] hover:underline">
                  Katalog Lengkap
                </Link>
              </li>
              <li>
                <Link href="/#cara-meminjam" className="text-[#425B76] hover:text-[#0D47A1] hover:underline">
                  Cara Meminjam
                </Link>
              </li>
              <li>
                <Link href="/#jadwal-lokasi" className="text-[#425B76] hover:text-[#0D47A1] hover:underline">
                  Jadwal &amp; Lokasi
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0D47A1]">Jadwal Lapak</p>
            <p className="mt-2.5 text-xs font-semibold text-[#0B2545] tabular-nums">
              {days}, {settings.jam_mulai}–{settings.jam_selesai} WITA
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#425B76]">
              Pengambilan dan pengembalian buku dilakukan langsung saat kegiatan berlangsung.
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0D47A1]">Privasi &amp; Admin</p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#425B76]">
              {settings.privasi_ringkas}
            </p>
            <p className="mt-3">
              <Link
                href="/admin/login"
                className="inline-flex rounded-full border border-[#90CAF9] bg-[#FFFFFF] px-4 py-1.5 text-xs font-semibold text-[#0D47A1] transition-colors hover:border-[#0D47A1] hover:bg-[#EEF6FD]"
              >
                Masuk Admin →
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[#BBDEFB] pt-5 text-xs text-[#425B76]">
          <span>{settings.nama_komunitas} · Desa Anjani, Suralaga, Lombok Timur</span>
          <span className="tabular-nums">Kontak: {settings.kontak_publik}</span>
        </div>
      </div>
    </footer>
  );
}
