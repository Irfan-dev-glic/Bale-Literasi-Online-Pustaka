import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarClock, Info } from 'lucide-react';
import { getPublicBookBySlug, getPublicSettings } from '@/lib/data/public';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { BookCoverVisual } from '@/components/public/BookCoverVisual';
import { BookStatusText } from '@/components/public/BookStatusText';
import { BorrowRequestButton } from '@/components/public/BorrowRequestButton';

export const dynamic = 'force-dynamic';

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ data: settings }, { data: book }] = await Promise.all([
    getPublicSettings(),
    getPublicBookBySlug(slug),
  ]);

  if (!book) {
    notFound();
  }

  const canBorrow = book.status === 'tersedia' && book.stok_tersedia > 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#E3F2FD] text-[#0B2545]">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <Link
          href="/katalog"
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#0D47A1] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Katalog</span>
        </Link>

        <article className="mt-5 rounded-xl border border-[#90CAF9] bg-[#FFFFFF] p-6 sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Sampul */}
            <div className="lg:col-span-4 flex justify-center lg:justify-start">
              <BookCoverVisual
                judul={book.judul}
                penulis={book.penulis}
                kategori={book.kategori}
                coverUrl={book.cover_url}
                size="lg"
              />
            </div>

            {/* Detail & Aksi */}
            <div className="lg:col-span-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#425B76]">
                  <span className="text-[#2196F3]">{book.kategori}</span>
                  <span aria-hidden="true">·</span>
                  <span>{book.lokasi_rak}</span>
                  {book.tahun_terbit && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{book.tahun_terbit}</span>
                    </>
                  )}
                </div>

                <h1 className="mt-3 font-serif text-2xl font-semibold leading-tight text-[#0B2545] sm:text-4xl text-balance">
                  {book.judul}
                </h1>
                <p className="mt-2 text-base font-medium text-[#425B76]">
                  Oleh {book.penulis}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-[#90CAF9] py-4">
                  <BookStatusText
                    status={book.status}
                    stokTersedia={book.stok_tersedia}
                    stokTotal={book.stok_total}
                  />
                  <span aria-hidden="true" className="text-[#90CAF9]">
                    |
                  </span>
                  <span className="text-xs text-[#425B76] tabular-nums">
                    Stok tersedia <strong className="text-[#0B2545]">{book.stok_tersedia}</strong>{' '}
                    dari <strong className="text-[#0B2545]">{book.stok_total}</strong> eksemplar
                  </span>
                </div>

                {/* Sinopsis */}
                <div className="mt-6">
                  <h2 className="text-sm font-bold text-[#0B2545]">Sinopsis</h2>
                  <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#425B76]">
                    {book.sinopsis || 'Sinopsis singkat buku belum ditambahkan oleh pengurus.'}
                  </p>
                </div>

                {/* Metadata Teknis */}
                <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#90CAF9] pt-6 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-[#425B76]">Penerbit</dt>
                    <dd className="mt-1 font-semibold text-[#0B2545]">{book.penerbit || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#425B76]">Tahun Terbit</dt>
                    <dd className="mt-1 font-semibold text-[#0B2545] tabular-nums">
                      {book.tahun_terbit || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#425B76]">ISBN</dt>
                    <dd className="mt-1 font-mono text-xs font-semibold text-[#0B2545] tabular-nums">
                      {book.isbn || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#425B76]">Lokasi Rak</dt>
                    <dd className="mt-1 font-semibold text-[#0B2545]">{book.lokasi_rak}</dd>
                  </div>
                </dl>
              </div>

              {/* Tombol Pengajuan & Ketentuan */}
              <div className="mt-8 border-t border-[#90CAF9] pt-6">
                {canBorrow ? (
                  <div className="space-y-4">
                    <BorrowRequestButton
                      bookId={book.id}
                      bookSlug={book.slug}
                      disabled={!canBorrow}
                    />
                    <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#425B76]">
                      <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#0D47A1]" aria-hidden="true" />
                      <p>
                        Pengambilan buku hanya dilayani saat kegiatan{' '}
                        {settings.hari_kegiatan?.join('–')} ({settings.jam_mulai}–
                        {settings.jam_selesai} WITA). Maksimal 1 buku aktif per orang dan masa
                        pinjam 7 hari kalender.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#90CAF9] bg-[#E3F2FD]/60 p-4 text-sm text-[#425B76]">
                    <div className="flex items-start gap-2.5">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3]" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[#0B2545]">
                          Tautan pengajuan belum tersedia saat ini
                        </p>
                        <p className="mt-1 text-xs leading-relaxed">
                          {book.status === 'dalam_perbaikan'
                            ? 'Eksemplar buku sedang dalam pemeriksaan atau perbaikan oleh pengurus.'
                            : 'Seluruh eksemplar sedang dipinjam atau direservasi. Silakan cek kembali setelah kegiatan akhir pekan.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </article>
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
}
