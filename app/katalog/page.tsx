import { getPublicBooks, getPublicSettings } from '@/lib/data/public';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { KatalogBrowser } from '@/components/public/KatalogBrowser';

export const dynamic = 'force-dynamic';

export default async function KatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const [{ data: settings }, { data: books, isDemoFallback }] = await Promise.all([
    getPublicSettings(),
    getPublicBooks(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#E3F2FD] text-[#0B2545]">
      <PublicHeader />

      {/* Architectural Page Header Band */}
      <section className="border-b border-[#90CAF9] bg-[#FFFFFF]">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-12">
          <p className="text-sm font-medium text-[#2196F3]">Koleksi Lapak Baca</p>
          <h1 className="mt-1.5 font-sans text-3xl font-bold tracking-tight text-[#0B2545] sm:text-4xl">
            Katalog Buku
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#425B76]">
            Telusuri buku yang tersedia untuk dipinjam saat kegiatan{' '}
            {settings.hari_kegiatan?.join(' & ')} di Panggung Penghormatan, Desa Anjani. Hanya buku
            dengan stok tersedia yang dapat diajukan.
          </p>
          {isDemoFallback && (
            <p className="mt-3 text-xs font-medium text-[#0D47A1]">
              Menampilkan data contoh bawaan (Supabase belum dihubungkan).
            </p>
          )}
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-10">
        <KatalogBrowser books={books} initialSearch={params.q ?? ''} />
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
}
