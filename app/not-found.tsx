import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { getPublicSettings } from '@/lib/data/public';

export default async function NotFound() {
  const { data: settings } = await getPublicSettings();

  return (
    <div className="min-h-screen flex flex-col bg-[#E3F2FD] text-[#0B2545]">
      <PublicHeader />

      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <div className="w-full rounded-[16px] border border-[#90CAF9] bg-[#FFFFFF] p-8 sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[4px] border border-[#BBDEFB] bg-[#EEF6FD] text-[#0D47A1]">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>

          <p className="mt-5 font-mono text-xs font-semibold text-[#425B76] tabular-nums">
            Halaman Tidak Ditemukan (404)
          </p>
          <h1 className="mt-2 font-serif text-2xl font-bold text-[#0B2545] sm:text-3xl text-balance">
            Buku atau halaman yang Anda cari belum tersedia
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#425B76]">
            Tautan mungkin sudah berubah atau judul buku telah dinonaktifkan oleh pengurus.
            Silakan kembali ke beranda atau telusuri koleksi aktif di katalog.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/katalog"
              className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#0D47A1] px-5 py-2 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1565C0]"
            >
              Jelajahi Katalog
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[#90CAF9] bg-[#FFFFFF] px-5 py-2 text-sm font-semibold text-[#0B2545] transition-colors hover:border-[#0D47A1] hover:text-[#0D47A1]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
}
