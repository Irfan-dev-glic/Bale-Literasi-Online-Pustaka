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

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <Link
          href={book ? `/buku/${book.slug}` : '/katalog'}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#0D47A1] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{book ? 'Kembali ke Detail Buku' : 'Kembali ke Katalog'}</span>
        </Link>

        <section className="mt-5 rounded-xl border border-[#90CAF9] bg-[#FFFFFF] p-6 sm:p-8">
          <p className="text-sm font-medium text-[#2196F3]">Langkah Pengajuan Peminjaman</p>
          <h1 className="mt-1.5 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
            Lanjutkan Pengisian Google Form
          </h1>

          {/* Peringatan tegas bahwa kode bukan bukti reservasi */}
          <div className="mt-5 rounded-lg border border-[#E8B84B] bg-[#E8B84B]/12 p-4 text-sm text-[#0B2545]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6712]" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Kode pengajuan ini BUKAN bukti persetujuan atau reservasi stok
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#0B2545]/85">
                  Pengajuan Anda belum disetujui. Stok buku hanya direservasi setelah admin Bale
                  Literasi memeriksa isian formulir Anda, memastikan stok masih tersedia, dan
                  memastikan nomor HP Anda tidak sedang meminjam buku lain.
                </p>
              </div>
            </div>
          </div>

          {codeDetails.isExpired && (
            <div className="mt-4 rounded-lg border border-[#B4443A]/40 bg-[#B4443A]/10 p-4 text-xs text-[#B4443A]">
              Kode sementara ini telah melewati masa berlaku 24 jam. Sebaiknya kembali ke halaman
              buku untuk memeriksa stok terbaru dan membuat kode baru.
            </div>
          )}

          {/* Ringkasan Buku */}
          {book ? (
            <div className="mt-6 flex items-center gap-4 rounded-lg border border-[#90CAF9] bg-[#E3F2FD]/45 p-4">
              <BookCoverVisual
                judul={book.judul}
                penulis={book.penulis}
                kategori={book.kategori}
                coverUrl={book.cover_url}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#2196F3]">{book.kategori}</p>
                <h2 className="mt-0.5 font-serif text-lg font-semibold text-[#0B2545] line-clamp-2">
                  {book.judul}
                </h2>
                <p className="mt-0.5 text-xs text-[#425B76]">
                  {book.penulis} · {book.lokasi_rak}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-[#90CAF9] bg-[#E3F2FD]/45 p-4 text-xs text-[#425B76]">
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
          <div className="mt-8 space-y-4 border-t border-[#90CAF9] pt-6 text-xs leading-relaxed text-[#425B76]">
            <div>
              <p className="font-semibold text-[#0B2545]">Jadwal Pengambilan & Aturan Singkat</p>
              <p className="mt-1">
                Pengambilan buku hanya dilakukan pada kegiatan{' '}
                {settings.hari_kegiatan?.join('–')} sekitar pukul {settings.jam_mulai}–
                {settings.jam_selesai} WITA di {settings.alamat_komunitas}. Maksimal 1 buku aktif
                per orang berdasarkan nomor HP, dengan lama pinjam maksimal 7 hari kalender sejak
                serah-terima.
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D47A1]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#0B2545]">Pemberitahuan Privasi</p>
                <p className="mt-1">{settings.privasi_ringkas}</p>
                <p className="mt-1">{settings.masa_simpan_data_note}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
}
