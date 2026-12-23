import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarClock, Info } from 'lucide-react';
import { getPublicBookBySlug, getPublicBooks } from '@/lib/server/books';
import { getPublicSettings } from '@/lib/server/settings';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { BookCoverVisual } from '@/components/books/BookCoverVisual';
import { BookAvailability } from '@/components/books/BookAvailability';
import { BorrowRequestButton } from '@/components/books/BorrowRequestButton';
import { OpenLibraryShelf } from '@/components/books/OpenLibraryShelf';

export const dynamic = 'force-dynamic';

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ data: settings }, { data: book }, { data: allBooks }] = await Promise.all([
    getPublicSettings(),
    getPublicBookBySlug(slug),
    getPublicBooks(),
  ]);

  if (!book) {
    notFound();
  }

  const canBorrow = book.status === 'tersedia' && book.stok_tersedia > 0;

  const sameCategory = allBooks.filter(
    (b) => b.id !== book.id && b.kategori === book.kategori
  );
  const otherBooks = allBooks.filter(
    (b) => b.id !== book.id && b.kategori !== book.kategori
  );
  const relatedBooks = [...sameCategory, ...otherBooks].slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-[#E3F2FD] text-[#0B2545]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-0 sm:px-4 sm:py-5 lg:px-6">
        <div className="overflow-hidden border-y border-[#90CAF9] bg-[#FFFFFF] sm:rounded-[16px] sm:border">
          {/* Breadcrumb Bar */}
          <div className="border-b border-[#BBDEFB] bg-[#F5FAFF] px-4 py-3 text-xs text-[#425B76] sm:px-8">
            <Link href="/" className="text-[#0D47A1] hover:underline">
              Beranda
            </Link>
            <span className="mx-1.5">/</span>
            <Link href="/katalog" className="text-[#0D47A1] hover:underline">
              Katalog
            </Link>
            <span className="mx-1.5">/</span>
            <Link
              href={`/katalog?kategori=${encodeURIComponent(book.kategori)}`}
              className="text-[#0D47A1] hover:underline"
            >
              {book.kategori}
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-[#0B2545]">{book.judul}</span>
          </div>

          <div className="px-4 py-7 sm:px-8 sm:py-9">
            {/* Classic Open Library Work Page 2-Column Split */}
            <article className="grid gap-8 lg:grid-cols-12">
              {/* Left Cover & Borrow Action Box */}
              <div className="lg:col-span-3 flex flex-col items-center lg:items-stretch">
                <div className="w-full max-w-[240px]">
                  <BookCoverVisual
                    judul={book.judul}
                    penulis={book.penulis}
                    kategori={book.kategori}
                    coverUrl={book.cover_url}
                    size="lg"
                  />
                </div>

                <div className="mt-4 w-full max-w-[240px] space-y-3 rounded-[4px] border border-[#BBDEFB] bg-[#F0F7FF] p-3.5">
                  <BookAvailability
                    status={book.status}
                    stokTersedia={book.stok_tersedia}
                    stokTotal={book.stok_total}
                  />

                  {canBorrow ? (
                    <BorrowRequestButton
                      bookId={book.id}
                      bookSlug={book.slug}
                      disabled={!canBorrow}
                      fullWidth
                    />
                  ) : (
                    <div className="rounded-full border border-[#90CAF9] bg-[#E3F2FD] px-3 py-2 text-center text-xs font-semibold text-[#425B76]">
                      {book.status === 'dalam_perbaikan'
                        ? 'Dalam Perbaikan'
                        : 'Stok Habis Sementara'}
                    </div>
                  )}

                  <p className="text-[11px] leading-relaxed text-[#425B76] tabular-nums">
                    Tersedia <strong className="text-[#0B2545]">{book.stok_tersedia}</strong> dari{' '}
                    <strong className="text-[#0B2545]">{book.stok_total}</strong> eksemplar.
                  </p>
                </div>
              </div>

              {/* Right Bibliographic Work Details */}
              <div className="lg:col-span-9 space-y-6">
                <div className="border-b border-[#BBDEFB] pb-5">
                  <h1 className="font-serif text-2xl font-bold leading-tight text-[#0B2545] sm:text-4xl text-balance">
                    {book.judul}
                  </h1>
                  <p className="mt-2 text-base text-[#425B76]">
                    oleh{' '}
                    <Link
                      href={`/katalog?q=${encodeURIComponent(book.penulis)}`}
                      className="font-semibold text-[#0D47A1] hover:underline"
                    >
                      {book.penulis}
                    </Link>
                  </p>
                </div>

                {/* Compact Open Library 4-Item Summary Bar */}
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-[4px] border border-[#BBDEFB] bg-[#F5FAFF] px-3 py-2.5 text-center">
                    <dt className="text-[11px] text-[#425B76]">Tahun Terbit</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#0B2545] tabular-nums">
                      {book.tahun_terbit || '—'}
                    </dd>
                  </div>
                  <div className="rounded-[4px] border border-[#BBDEFB] bg-[#F5FAFF] px-3 py-2.5 text-center">
                    <dt className="text-[11px] text-[#425B76]">Kategori</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#0B2545] truncate">
                      {book.kategori}
                    </dd>
                  </div>
                  <div className="rounded-[4px] border border-[#BBDEFB] bg-[#F5FAFF] px-3 py-2.5 text-center">
                    <dt className="text-[11px] text-[#425B76]">Stok Tersedia</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#0D47A1] tabular-nums">
                      {book.stok_tersedia} / {book.stok_total}
                    </dd>
                  </div>
                  <div className="rounded-[4px] border border-[#BBDEFB] bg-[#F5FAFF] px-3 py-2.5 text-center">
                    <dt className="text-[11px] text-[#425B76]">Lokasi Rak</dt>
                    <dd className="mt-0.5 text-xs font-bold text-[#0B2545] truncate">
                      {book.lokasi_rak}
                    </dd>
                  </div>
                </dl>

                {/* Synopsis */}
                <div>
                  <h2 className="border-b border-[#BBDEFB] pb-1.5 text-sm font-bold text-[#0B2545]">
                    Tentang Buku Ini
                  </h2>
                  <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#0B2545]">
                    {book.sinopsis || 'Sinopsis singkat buku belum ditambahkan oleh pengurus.'}
                  </p>
                </div>

                {/* Classic Bibliographic Details Table */}
                <div>
                  <h2 className="border-b border-[#BBDEFB] pb-1.5 text-sm font-bold text-[#0B2545]">
                    Detail Edisi &amp; Lokasi
                  </h2>
                  <dl className="mt-2 divide-y divide-[#DCECFB] text-sm">
                    <div className="grid grid-cols-3 gap-4 py-2.5">
                      <dt className="text-xs font-medium text-[#425B76]">Penerbit</dt>
                      <dd className="col-span-2 text-xs text-[#0B2545]">{book.penerbit || '—'}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-4 py-2.5">
                      <dt className="text-xs font-medium text-[#425B76]">Tahun Terbit</dt>
                      <dd className="col-span-2 text-xs text-[#0B2545] tabular-nums">
                        {book.tahun_terbit || '—'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-3 gap-4 py-2.5">
                      <dt className="text-xs font-medium text-[#425B76]">ISBN</dt>
                      <dd className="col-span-2 font-mono text-xs text-[#0B2545] tabular-nums">
                        {book.isbn || '—'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-3 gap-4 py-2.5">
                      <dt className="text-xs font-medium text-[#425B76]">Lokasi Rak</dt>
                      <dd className="col-span-2 text-xs text-[#0B2545]">{book.lokasi_rak}</dd>
                    </div>
                  </dl>
                </div>

                {/* Operational Borrow Notice */}
                {canBorrow ? (
                  <div className="flex items-start gap-2.5 rounded-[4px] border border-[#BBDEFB] bg-[#EEF6FD] p-3.5 text-xs leading-relaxed text-[#425B76]">
                    <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#0D47A1]" aria-hidden="true" />
                    <p>
                      Pengambilan buku hanya dilayani saat kegiatan{' '}
                      {settings.hari_kegiatan?.join('–')} ({settings.jam_mulai}–
                      {settings.jam_selesai} WITA). Maksimal 1 buku aktif per orang dan masa pinjam
                      7 hari kalender sejak tanggal serah-terima.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-[4px] border border-[#D4C39A] bg-[#FFF8E1] p-3.5 text-xs leading-relaxed text-[#5F4B1E]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5D12]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">Tautan pengajuan belum tersedia saat ini</p>
                      <p className="mt-0.5">
                        {book.status === 'dalam_perbaikan'
                          ? 'Eksemplar buku sedang dalam pemeriksaan atau perbaikan oleh pengurus.'
                          : 'Seluruh eksemplar sedang dipinjam atau direservasi. Silakan cek kembali setelah kegiatan akhir pekan.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </article>

            {/* Related Books Shelf Carousel */}
            {relatedBooks.length > 0 && (
              <div className="mt-12 border-t border-[#BBDEFB] pt-8">
                <OpenLibraryShelf
                  title="Koleksi Lainnya di Rak Kami"
                  viewAllHref="/katalog"
                  viewAllLabel="Lihat semua buku"
                  books={relatedBooks}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer settings={settings} />
    </div>
  );
}
