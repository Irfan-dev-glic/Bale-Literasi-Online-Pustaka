import Link from 'next/link';
import { AlertTriangle, ArrowLeft, ShieldCheck } from 'lucide-react';
import {
  getBorrowCodeDetails,
  getPublicBookBySlug,
  getPublicSettings,
} from '@/lib/data/public';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { BookCoverVisual } from '@/components/public/BookCoverVisual';
import { CopyCodePanel } from '@/components/public/CopyCodePanel';

export const dynamic = 'force-dynamic';

function buildPrefilledGoogleFormUrl(
  baseUrl: string,
  kode: string,
  bookTitle: string,
  kodeEntry: string,
  bukuEntry: string
): string {
  if (!baseUrl) return '';
  try {
    const url = new URL(baseUrl);
    if (kodeEntry) {
      url.searchParams.set(kodeEntry, kode);
    }
    if (bukuEntry && bookTitle) {
      url.searchParams.set(bukuEntry, bookTitle);
    }
    return url.toString();
  } catch {
    return baseUrl;
  }
}

export default async function BorrowRequestPage({
  params,
  searchParams,
}: {
  params: Promise<{ kode: string }>;
  searchParams: Promise<{ slug?: string }>;
}) {
  const { kode } = await params;
  const { slug } = await searchParams;

  const [{ data: settings }, codeDetails] = await Promise.all([
    getPublicSettings(),
    getBorrowCodeDetails(kode),
  ]);

  let book = codeDetails.book;
  if (!book && slug) {
    const fallbackBook = await getPublicBookBySlug(slug);
    book = fallbackBook.data;
  }

  const formUrl = buildPrefilledGoogleFormUrl(
    settings.google_form_url,
    kode,
    book?.judul ?? '',
    settings.prefill_kode_entry,
    settings.prefill_buku_entry
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#E3F2FD] text-[#0B2545]">
      <PublicHeader />

      <main className="mx-auto w-full max-w-[820px] flex-1 px-0 sm:px-4 sm:py-5 lg:px-6">
        <div className="overflow-hidden border-y border-[#90CAF9] bg-[#FFFFFF] sm:rounded-[16px] sm:border">
          <div className="border-b border-[#BBDEFB] bg-[#F5FAFF] px-4 py-3 sm:px-8">
            <Link
              href={book ? `/buku/${book.slug}` : '/katalog'}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#0D47A1] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{book ? 'Kembali ke Detail Buku' : 'Kembali ke Katalog'}</span>
            </Link>
          </div>

          <section className="px-4 py-7 sm:px-8 sm:py-8">
            <p className="text-xs font-semibold text-[#425B76]">Langkah Pengajuan Peminjaman</p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-[#0B2545] sm:text-3xl">
              Lanjutkan Pengisian Google Form
            </h1>

            {/* Peringatan tegas bahwa kode bukan bukti reservasi */}
            <div className="mt-5 rounded-[4px] border border-[#D4C39A] bg-[#FFF8E1] p-4 text-sm text-[#0B2545]">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A5D12]" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Kode pengajuan ini BUKAN bukti persetujuan atau reservasi stok
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5F4B1E]">
                    Pengajuan Anda belum disetujui. Stok buku hanya direservasi setelah admin Bale
                    Literasi memeriksa isian formulir Anda, memastikan stok masih tersedia, dan
                    memastikan nomor HP Anda tidak sedang meminjam buku lain.
                  </p>
                </div>
              </div>
            </div>

            {codeDetails.isExpired && (
              <div className="mt-4 rounded-[4px] border border-[#B4443A]/40 bg-[#B4443A]/10 p-4 text-xs text-[#B4443A]">
                Kode sementara ini telah melewati masa berlaku 24 jam. Sebaiknya kembali ke halaman
                buku untuk memeriksa stok terbaru dan membuat kode baru.
              </div>
            )}

            {/* Ringkasan Buku */}
            {book ? (
              <div className="mt-6 flex items-center gap-4 rounded-[4px] border border-[#BBDEFB] bg-[#F5FAFF] p-4">
                <BookCoverVisual
                  judul={book.judul}
                  penulis={book.penulis}
                  kategori={book.kategori}
                  coverUrl={book.cover_url}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#425B76]">{book.kategori}</p>
                  <h2 className="mt-0.5 font-serif text-lg font-bold text-[#0B2545] line-clamp-2">
                    {book.judul}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#425B76]">
                    {book.penulis} · {book.lokasi_rak}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-[4px] border border-[#BBDEFB] bg-[#F5FAFF] p-4 text-xs text-[#425B76]">
                Kode pengajuan: <strong className="font-mono text-[#0D47A1]">{kode}</strong>. Pastikan
                Anda menuliskan judul buku yang dipilih dengan benar di dalam Google Form.
              </div>
            )}

            {/* Panel Salin Kode + Tautan Google Form */}
            <div className="mt-6">
              <CopyCodePanel
                kode={kode}
                googleFormUrl={formUrl}
                bookTitle={book?.judul ?? 'Buku pilihan Anda'}
              />
            </div>

            {/* Catatan Pengambilan & Privasi */}
            <div className="mt-8 space-y-4 border-t border-[#BBDEFB] pt-6 text-xs leading-relaxed text-[#425B76]">
              <div>
                <p className="font-semibold text-[#0B2545]">Jadwal Pengambilan &amp; Aturan Singkat</p>
                <p className="mt-1">
                  Pengambilan buku hanya dilakukan pada kegiatan{' '}
                  {settings.hari_kegiatan?.join('–')} sekitar pukul {settings.jam_mulai}–
                  {settings.jam_selesai} WITA di {settings.alamat_komunitas}. Maksimal 1 buku aktif
                  per orang berdasarkan nomor HP, dengan lama pinjam maksimal 7 hari kalender sejak
                  serah-terima.
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4F]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0B2545]">Pemberitahuan Privasi</p>
                  <p className="mt-1">{settings.privasi_ringkas}</p>
                  <p className="mt-1">{settings.masa_simpan_data_note}</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
}
