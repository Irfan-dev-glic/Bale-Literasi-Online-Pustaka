import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PublicSettings } from '@/types/database';

export function PublicFooter({ settings }: { settings: PublicSettings }) {
  const days = settings.hari_kegiatan?.join('–') || 'Sabtu–Minggu';

  return (
    <footer className="border-t border-[#90CAF9]/40 bg-[#0D47A1] text-[#E3F2FD]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-sans text-lg font-bold tracking-tight text-[#FFFFFF]">
              {settings.nama_komunitas}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#E3F2FD]/90">
              {settings.alamat_komunitas}
            </p>
            <div className="mt-5">
              <Link
                href="/katalog"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0D47A1] transition-colors hover:bg-[#E3F2FD]"
              >
                <span>Buka Katalog Koleksi</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="text-sm font-semibold text-[#FFFFFF]">Jadwal Kegiatan</p>
            <p className="mt-3 text-sm text-[#E3F2FD] tabular-nums">
              {days}, sekitar {settings.jam_mulai}–{settings.jam_selesai} WITA
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#90CAF9]">
              Pengambilan dan pengembalian buku hanya dilayani secara langsung saat kegiatan
              berlangsung.
            </p>
          </div>

          <div className="md:col-span-4">
            <p className="text-sm font-semibold text-[#FFFFFF]">Privasi & Pengelolaan</p>
            <p className="mt-3 text-xs leading-relaxed text-[#E3F2FD]/90">
              {settings.privasi_ringkas}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-5 text-xs font-semibold">
              <Link href="/katalog" className="text-[#FFFFFF] hover:text-[#90CAF9] hover:underline">
                Katalog Buku
              </Link>
              <Link
                href="/#cara-meminjam"
                className="text-[#E3F2FD]/90 hover:text-[#FFFFFF] hover:underline"
              >
                Alur Pinjam
              </Link>
              <Link
                href="/admin/login"
                className="text-[#90CAF9] hover:text-[#FFFFFF] hover:underline"
              >
                Masuk Admin
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#90CAF9]/30 pt-6 text-xs text-[#90CAF9]">
          <span>
            {settings.nama_komunitas} · Desa Anjani, Kecamatan Suralaga, Lombok Timur
          </span>
          <span className="tabular-nums">Kontak resmi: {settings.kontak_publik}</span>
        </div>
      </div>
    </footer>
  );
}
