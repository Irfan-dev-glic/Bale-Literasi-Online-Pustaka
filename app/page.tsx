import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { getPublicBooks, getPublicSettings } from '@/lib/data/public';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { BookCoverVisual } from '@/components/public/BookCoverVisual';
import { BookStatusText } from '@/components/public/BookStatusText';
import { MotionFade } from '@/components/public/MotionFade';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [{ data: settings, isDemoFallback: settingsDemo }, { data: allBooks, isDemoFallback: booksDemo }] =
    await Promise.all([getPublicSettings(), getPublicBooks()]);

  const featuredBooks = allBooks.filter((b) => b.is_featured).slice(0, 6);
  const showcaseBooks = featuredBooks.length > 0 ? featuredBooks : allBooks.slice(0, 6);
  const totalAvailableCopies = allBooks.reduce((acc, b) => acc + b.stok_tersedia, 0);
  const daysText = settings.hari_kegiatan?.join(' & ') || 'Sabtu & Minggu';

  const steps = [
    {
      num: '01.',
      title: 'Pilih buku yang tersedia',
      desc: 'Telusuri katalog koleksi dan pastikan status eksemplar menunjukkan Tersedia atau Tersisa 1 sebelum mengajukan.',
    },
    {
      num: '02.',
      title: 'Buat kode & isi Google Form',
      desc: 'Klik Ajukan Peminjaman untuk memperoleh kode sementara, lalu lengkapi formulir resmi komunitas.',
    },
    {
      num: '03.',
      title: 'Tunggu verifikasi pengurus',
      desc: 'Kode pengajuan bukan bukti reservasi. Admin memeriksa ketersediaan stok dan batas 1 buku aktif per nomor HP.',
    },
    {
      num: '04.',
      title: 'Ambil & kembalikan saat kegiatan',
      desc: 'Pengambilan dan pengembalian dilakukan langsung di lapak. Durasi pinjam maksimal 7 hari kalender.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0B2545]">
      <PublicHeader />

      <main className="flex-1">
        {(settingsDemo || booksDemo) && (
          <div className="border-b border-[#90CAF9] bg-[#E3F2FD]">
            <div className="mx-auto max-w-6xl px-4 py-2.5 text-xs text-[#0D47A1] sm:px-6">
              Mode pratinjau katalog contoh aktif — hubungkan variabel lingkungan Supabase agar data
              buku dan pengaturan komunitas terbaca langsung dari basis data.
            </div>
          </div>
        )}

        {/* Band 1: Hero Architectural Split + 4-Column Operational Strip */}
        <section className="bg-[#FFFFFF]">
          <div className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 lg:pt-16 lg:pb-16">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch">
              <MotionFade className="flex flex-col justify-between lg:col-span-7 lg:pr-4">
                <div>
                  <p className="text-sm font-medium text-[#2196F3]">
                    Panggung Penghormatan · Desa Anjani, Lombok Timur
                  </p>
                  <h1 className="mt-4 max-w-2xl font-sans text-[clamp(2.25rem,4.3vw,3.65rem)] font-bold leading-[1.08] tracking-tight text-[#0B2545] text-balance">
                    Membaca bersama di Lapak Baca — Bale Literasi
                  </h1>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-[#425B76]">
                    Layanan peminjaman buku komunitas secara gratis untuk warga sekitar. Telusuri
                    koleksi yang tersedia di katalog, ajukan lewat formulir resmi, dan ambil buku
                    saat kegiatan akhir pekan berlangsung.
                  </p>
                </div>

                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <Link
                    href="/katalog"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#0D47A1] px-6 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1565C0] whitespace-nowrap"
                  >
                    <span>Lihat Katalog Buku</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href="#cara-meminjam"
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border border-[#90CAF9] bg-[#E3F2FD]/50 px-5 py-3 text-sm font-semibold text-[#0D47A1] transition-colors hover:border-[#2196F3] hover:bg-[#E3F2FD] whitespace-nowrap"
                  >
                    <span>Pelajari Alur Pinjam</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </MotionFade>

              {/* High-Contrast Maritime Navy Operational Panel */}
              <MotionFade delay={0.06} className="lg:col-span-5">
                <div className="flex h-full flex-col justify-between rounded-xl bg-[#0D47A1] p-6 text-[#FFFFFF] sm:p-8">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#90CAF9]/30 pb-4">
                      <h2 className="font-sans text-lg font-bold tracking-tight text-[#FFFFFF]">
                        Informasi Operasional Lapak
                      </h2>
                      <span className="text-xs font-medium text-[#90CAF9] tabular-nums">
                        WITA
                      </span>
                    </div>

                    <dl className="mt-2 divide-y divide-[#90CAF9]/25 text-sm">
                      <div className="py-4 flex items-start gap-3">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#90CAF9]" aria-hidden="true" />
                        <div>
                          <dt className="text-xs font-medium text-[#90CAF9]">Lokasi Kegiatan</dt>
                          <dd className="mt-1 text-[#FFFFFF] leading-snug">
                            {settings.alamat_komunitas}
                          </dd>
                        </div>
                      </div>

                      <div className="py-4 flex items-start gap-3">
                        <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#90CAF9]" aria-hidden="true" />
                        <div>
                          <dt className="text-xs font-medium text-[#90CAF9]">Jadwal Lapak</dt>
                          <dd className="mt-1 text-[#FFFFFF] tabular-nums">
                            {daysText}, sekitar {settings.jam_mulai}–{settings.jam_selesai} WITA
                            {!settings.konfirmasi_jam_selesai && (
                              <span className="mt-1 block text-xs text-[#E3F2FD]/80">
                                Jam selesai bersifat perkiraan dan dapat disesuaikan pengurus.
                              </span>
                            )}
                          </dd>
                        </div>
                      </div>

                      <div className="py-4 flex items-start gap-3">
                        <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#90CAF9]" aria-hidden="true" />
                        <div>
                          <dt className="text-xs font-medium text-[#90CAF9]">Ketentuan Pinjam</dt>
                          <dd className="mt-1 text-[#E3F2FD] leading-snug">
                            Maksimal 1 buku aktif per orang berdasarkan nomor HP. Masa pinjam 7 hari
                            kalender sejak serah-terima.
                          </dd>
                        </div>
                      </div>
                    </dl>
                  </div>

                  <p className="mt-4 border-t border-[#90CAF9]/30 pt-4 text-xs text-[#90CAF9]">
                    Pengambilan & pengembalian hanya dilayani langsung di lokasi saat kegiatan
                    berlangsung.
                  </p>
                </div>
              </MotionFade>
            </div>

            {/* Full-Width 4-Column Architectural KPI Strip */}
            <div className="mt-10 grid grid-cols-2 divide-y divide-[#90CAF9] rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/55 lg:grid-cols-4 lg:divide-y-0 lg:divide-x">
              <div className="p-5">
                <p className="text-xs font-medium text-[#425B76]">Judul di Katalog</p>
                <p className="mt-1.5 font-sans text-2xl font-bold text-[#0B2545] tabular-nums sm:text-3xl">
                  {allBooks.length}
                </p>
              </div>
              <div className="p-5 border-l border-[#90CAF9] lg:border-l-0">
                <p className="text-xs font-medium text-[#425B76]">Eksemplar Tersedia</p>
                <p className="mt-1.5 font-sans text-2xl font-bold text-[#0D47A1] tabular-nums sm:text-3xl">
                  {totalAvailableCopies}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-[#425B76]">Hari Kegiatan</p>
                <p className="mt-1.5 font-sans text-lg font-bold text-[#0B2545] sm:text-xl">
                  {daysText}
                </p>
              </div>
              <div className="p-5 border-l border-[#90CAF9] lg:border-l-0">
                <p className="text-xs font-medium text-[#425B76]">Batas Pinjam</p>
                <p className="mt-1.5 font-sans text-lg font-bold text-[#0B2545] tabular-nums sm:text-xl">
                  7 Hari Kalender
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Buku Pilihan Pekan Ini */}
        <section className="border-t border-[#90CAF9] bg-[#E3F2FD]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#90CAF9] pb-6">
              <div>
                <p className="text-sm font-medium text-[#2196F3]">Koleksi Terpilih</p>
                <h2 className="mt-1.5 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
                  Buku Pilihan Pekan Ini
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-[#425B76]">
                  Sebagian bacaan sastra, pemikiran, sejarah lokal, dan buku anak yang dapat
                  langsung Anda ajukan dari katalog kami.
                </p>
              </div>
              <Link
                href="/katalog"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#90CAF9] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0D47A1] transition-colors hover:border-[#2196F3] whitespace-nowrap"
              >
                <span>Buka seluruh katalog</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {showcaseBooks.map((book) => (
                <Link
                  key={book.id}
                  href={`/buku/${book.slug}`}
                  className="group flex gap-4 rounded-xl border border-[#90CAF9] bg-[#FFFFFF] p-4 transition-colors duration-150 hover:border-[#2196F3]"
                >
                  <div className="shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5">
                    <BookCoverVisual
                      judul={book.judul}
                      penulis={book.penulis}
                      kategori={book.kategori}
                      coverUrl={book.cover_url}
                      size="sm"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <p className="text-xs font-medium text-[#425B76] truncate">
                        {book.kategori}
                        {book.tahun_terbit ? ` · ${book.tahun_terbit}` : ''}
                      </p>
                      <h3 className="mt-1 font-serif text-base font-semibold leading-snug text-[#0B2545] group-hover:text-[#0D47A1] line-clamp-2">
                        {book.judul}
                      </h3>
                      <p className="mt-1 text-xs text-[#425B76] truncate">{book.penulis}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#90CAF9]/70 pt-2.5">
                      <BookStatusText
                        status={book.status}
                        stokTersedia={book.stok_tersedia}
                        stokTotal={book.stok_total}
                      />
                      <span className="text-xs font-semibold text-[#0D47A1] whitespace-nowrap">
                        Detail →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Band 3: Cara Meminjam Buku (Numbered Editorial Workflow) */}
        <section id="cara-meminjam" className="border-t border-[#90CAF9] bg-[#FFFFFF]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-sm font-medium text-[#2196F3]">Alur Peminjaman</p>
                <h2 className="mt-1.5 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl text-balance">
                  Cara Meminjam Buku
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#425B76]">
                  Tanpa perlu membuat akun peminjam. Setiap pengajuan diperiksa terlebih dahulu
                  oleh admin Bale Literasi sebelum stok buku disiapkan di lapak.
                </p>
                <div className="mt-6">
                  <Link
                    href="/katalog"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0D47A1] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1565C0]"
                  >
                    <span>Pilih Buku Sekarang</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-8">
                <ol className="divide-y divide-[#90CAF9] border-y border-[#90CAF9]">
                  {steps.map((step) => (
                    <li
                      key={step.num}
                      className="grid gap-3 py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                    >
                      <span className="font-mono text-base font-semibold text-[#2196F3] tabular-nums sm:col-span-2">
                        {step.num}
                      </span>
                      <div className="sm:col-span-10">
                        <h3 className="font-sans text-lg font-bold text-[#0B2545]">
                          {step.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#425B76]">{step.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Band 4: Lokasi, Jadwal & Privasi */}
        <section id="jadwal-lokasi" className="border-t border-[#90CAF9] bg-[#E3F2FD]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-[#90CAF9] bg-[#FFFFFF] p-7">
                <p className="text-sm font-medium text-[#2196F3]">Titik Temu Komunitas</p>
                <h2 className="mt-1.5 font-sans text-xl font-bold text-[#0B2545]">
                  Lokasi & Kontak Komunitas
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#0B2545]">
                  {settings.alamat_komunitas}
                </p>

                <dl className="mt-6 divide-y divide-[#90CAF9]/70 border-t border-[#90CAF9] text-sm">
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-[#425B76]">Hari kegiatan</dt>
                    <dd className="font-semibold text-[#0B2545] text-right">{daysText}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-[#425B76]">Jam buka</dt>
                    <dd className="font-semibold text-[#0B2545] tabular-nums text-right">
                      {settings.jam_mulai}–{settings.jam_selesai} WITA
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-[#425B76]">Kontak resmi</dt>
                    <dd className="font-semibold text-[#0D47A1] text-right">
                      {settings.kontak_publik}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#90CAF9] bg-[#FFFFFF] p-7">
                <div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-5 w-5 text-[#0D47A1]" aria-hidden="true" />
                    <h2 className="font-sans text-xl font-bold text-[#0B2545]">
                      Komitmen Privasi Data Peminjam
                    </h2>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#425B76]">
                    {settings.privasi_ringkas}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#425B76]">
                    Data nama lengkap, nomor HP, atau alamat peminjam lain hanya dapat diakses oleh
                    pengurus terautentikasi dan tidak pernah ditampilkan di halaman publik situs ini.
                  </p>
                </div>

                <div className="mt-6 border-t border-[#90CAF9] pt-4 text-xs text-[#425B76]">
                  {settings.masa_simpan_data_note}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
}
