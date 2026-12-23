import { getPublicBooks } from '@/lib/server/books';
import { getPublicSettings } from '@/lib/server/settings';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { KatalogBrowser } from '@/components/books/KatalogBrowser';

export const dynamic = 'force-dynamic';

export default async function KatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kategori?: string; status?: string }>;
}) {
  const params = await searchParams;
  const [{ data: settings }, { data: books, isDemoFallback }] = await Promise.all([
    getPublicSettings(),
    getPublicBooks(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#E3F2FD] text-[#0B2545]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-0 sm:px-4 sm:py-5 lg:px-6">
        <div className="overflow-hidden border-y border-[#90CAF9] bg-[#FFFFFF] sm:rounded-[16px] sm:border">
          <header className="border-b border-[#BBDEFB] bg-[#F5FAFF] px-4 py-6 sm:px-8 sm:py-7">
            <p className="text-xs font-semibold text-[#0D47A1]">Koleksi Komunitas</p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-[#0B2545] sm:text-3xl">
              Katalog Buku Lapak Baca
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#425B76] sm:text-sm">
              Telusuri seluruh koleksi yang tersedia untuk dipinjam saat kegiatan{' '}
              {settings.hari_kegiatan?.join(' & ')} di Panggung Penghormatan, Desa Anjani.
            </p>
            {isDemoFallback && (
              <p className="mt-3 inline-block rounded-full border border-[#D4C39A] bg-[#FFF8E1] px-3 py-1 text-[11px] font-medium text-[#5F4B1E]">
                Menampilkan {books.length} data contoh bawaan (Supabase belum terhubung).
              </p>
            )}
          </header>

          <section className="px-4 py-6 sm:px-8 sm:py-7">
            <KatalogBrowser
              books={books}
              initialSearch={params.q ?? ''}
              initialCategory={params.kategori ?? 'semua'}
              initialAvailability={
                params.status === 'tersedia' ||
                params.status === 'habis' ||
                params.status === 'perbaikan'
                  ? params.status
                  : 'semua'
              }
            />
          </section>
        </div>
      </main>

      <Footer settings={settings} />
    </div>
  );
}
