import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ChevronRight,
  Compass,
  Library,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { getPublicBooks } from '@/lib/server/books';
import { getPublicSettings } from '@/lib/server/settings';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { OpenLibraryShelf } from '@/components/books/OpenLibraryShelf';
import { MotionFade } from '@/components/books/MotionFade';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [
    { data: settings, isDemoFallback: settingsDemo },
    { data: allBooks, isDemoFallback: booksDemo },
  ] = await Promise.all([getPublicSettings(), getPublicBooks()]);

  const featuredBooks = allBooks.filter((b) => b.is_featured);
  const shelfTrending = featuredBooks.length >= 4 ? featuredBooks : allBooks;
  const availableNowBooks = allBooks.filter(
    (b) => b.status === 'tersedia' && b.stok_tersedia > 0
  );
  const sastraBooks = allBooks.filter((b) =>
    b.kategori.toLowerCase().includes('sastra') || b.kategori.toLowerCase().includes('fiksi')
  );
  const totalAvailableCopies = allBooks.reduce((acc, b) => acc + b.stok_tersedia, 0);
  const daysText = settings.hari_kegiatan?.join(' & ') || 'Sabtu & Minggu';

  const categoryCounts = new Map<string, number>();
  allBooks.forEach((b) => {
    categoryCounts.set(b.kategori, (categoryCounts.get(b.kategori) ?? 0) + 1);
  });
  const categories = Array.from(categoryCounts.entries()).sort((a, b) =>
    a[0].localeCompare(b[0], 'id')
  );

  const welcomeCards = [
    {
      href: '/katalog?status=tersedia',
      icon: BookOpen,
      title: 'Pinjam Buku Gratis',
      desc: `${totalAvailableCopies} eksemplar siap dipinjam saat kegiatan akhir pekan.`,
    },
    {
      href: '/#cara-meminjam',
      icon: CalendarClock,
      title: 'Aturan & Jadwal Pinjam',
      desc: `Maks. 1 buku aktif per nomor HP · 7 hari · ${daysText}.`,
    },
    {
      href: '/katalog',
      icon: Compass,
      title: 'Jelajahi Rak Komunitas',
      desc: `${allBooks.length} judul pilihan lintas ${categories.length} kategori bacaan.`,
    },
  ];

  const steps = [
    {
      num: '1',
      title: 'Pilih Buku',
      desc: 'Telusuri katalog dan pilih judul yang bertanda tersedia di rak komunitas.',
    },
    {
      num: '2',
      title: 'Buat Kode & Isi Form',
      desc: 'Klik Ajukan Peminjaman untuk kode sementara, lalu isi Google Form resmi.',
    },
    {
      num: '3',
      title: 'Verifikasi Pengurus',
      desc: 'Kode bukan bukti reservasi. Admin memeriksa stok & batas 1 buku aktif per nomor HP.',
    },
    {
      num: '4',
      title: 'Ambil saat Kegiatan',
      desc: 'Serah-terima di lapak akhir pekan. Masa pinjam maksimal 7 hari kalender.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#E3F2FD] text-[#0B2545]">
      <Navbar />

      {/* Central white framed canvas floating over #E3F2FD — exact Open Library layout rhythm */}
      <main className="mx-auto w-full max-w-[1180px] flex-1 px-0 sm:px-4 sm:py-5 lg:px-6">
        <div className="overflow-hidden border-y border-[#90CAF9] bg-[#FFFFFF] sm:rounded-[16px] sm:border">
          {(settingsDemo || booksDemo) && (
            <div className="border-b border-[#D4C39A] bg-[#FFF8E1] px-4 py-2 text-center text-xs text-[#5F4B1E] sm:px-8">
              Mode pratinjau katalog — menampilkan {allBooks.length} contoh buku bawaan (Supabase
              belum terhubung).
            </div>
          )}

          {/* Open Library Welcome Hero with Cozy Library Photo Background */}
          <MotionFade>
            <section className="relative overflow-hidden border-b border-[#90CAF9] px-4 py-10 sm:px-8 sm:py-12">
              <Image
                src="/images/hero-library.jpg"
                alt="Suasana ruang baca dan rak buku kayu Bale Literasi"
                fill
                priority
                sizes="(max-width: 1180px) 100vw, 1180px"
                referrerPolicy="no-referrer"
                className="object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-[#0B2545]/82 via-[#0B2545]/72 to-[#0D47A1]/78"
              />

              <div className="relative z-10 mx-auto max-w-4xl text-center">
                <p className="inline-flex items-center gap-1.5 rounded-full border border-[#90CAF9]/50 bg-[#0D47A1]/65 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#E3F2FD] backdrop-blur-sm">
                  <Library className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Selamat Datang di Lapak Baca</span>
                </p>

                <h1 className="mt-4 font-serif text-3xl font-bold leading-tight text-[#FFFFFF] sm:text-5xl text-balance">
                  Satu Rak Terbuka untuk Semua Pembaca di Desa Anjani
                </h1>

                <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#E3F2FD] sm:text-base">
                  Katalog buku gratis milik komunitas Bale Literasi. Cari judul favoritmu, buat
                  kode pengajuan, dan ambil langsung saat kegiatan {daysText}.
                </p>

                {/* Signature Elliptical Hero Search Bar */}
                <form
                  action="/katalog"
                  method="GET"
                  className="mx-auto mt-6 flex max-w-xl items-center overflow-hidden rounded-full border border-[#90CAF9]/80 bg-[#FFFFFF] p-1.5 shadow-sm focus-within:border-[#2196F3]"
                >
                  <select
                    name="status"
                    aria-label="Filter ketersediaan"
                    defaultValue=""
                    className="hidden sm:block h-10 shrink-0 rounded-l-full border-r border-[#BBDEFB] bg-transparent pl-4 pr-2.5 text-xs font-semibold text-[#0B2545] focus:outline-none cursor-pointer"
                  >
                    <option value="">Semua</option>
                    <option value="tersedia">Tersedia</option>
                    <option value="habis">Habis</option>
                  </select>
                  <input
                    type="search"
                    name="q"
                    placeholder="Cari judul buku, penulis, kategori, atau ISBN..."
                    aria-label="Cari buku dalam katalog"
                    className="h-10 min-w-0 flex-1 bg-transparent pl-4 pr-2 text-sm text-[#0B2545] placeholder:text-[#425B76]/80 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#0D47A1] px-5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1565C0]"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>Cari</span>
                  </button>
                </form>

                {/* Iconic Open Library 3-Card Welcome Strip */}
                <div className="mt-8 grid gap-3 sm:grid-cols-3 text-left">
                  {welcomeCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <Link
                        key={card.title}
                        href={card.href}
                        className="group flex items-start gap-3 rounded-[14px] border border-[#90CAF9]/55 bg-[#FFFFFF]/95 p-4 text-[#0B2545] backdrop-blur-sm transition-colors hover:border-[#2196F3] hover:bg-[#FFFFFF]"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E3F2FD] text-[#0D47A1] transition-colors group-hover:bg-[#0D47A1] group-hover:text-[#FFFFFF]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center justify-between gap-1 text-xs font-bold text-[#0B2545] group-hover:text-[#0D47A1]">
                            <span>{card.title}</span>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#425B76]" aria-hidden="true" />
                          </p>
                          <p className="mt-1 text-[11px] leading-snug text-[#425B76]">{card.desc}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>
          </MotionFade>

          {/* Horizontal Open Library Bookshelf Rows */}
          <div className="px-4 py-8 sm:px-8 sm:py-10 space-y-10">
            <OpenLibraryShelf
              title="Buku Pilihan di Rak"
              viewAllHref="/katalog"
              viewAllLabel="Lihat semua"
              books={shelfTrending}
            />

            {availableNowBooks.length > 0 && (
              <OpenLibraryShelf
                title="Siap Dipinjam Akhir Pekan Ini"
                viewAllHref="/katalog?status=tersedia"
                viewAllLabel="Semua yang tersedia"
                books={availableNowBooks}
              />
            )}

            {sastraBooks.length > 0 && (
              <OpenLibraryShelf
                title="Sastra & Fiksi Nusantara"
                viewAllHref="/katalog?kategori=Sastra%20%26%20Fiksi"
                viewAllLabel="Lihat kategori"
                books={sastraBooks}
              />
            )}

            {/* Open Library "Browse by Subject" Icon Tiles */}
            <section className="pt-2">
              <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-[#BBDEFB] pb-2">
                <h2 className="font-serif text-lg font-bold text-[#0D47A1] sm:text-[21px]">
                  Telusuri Berdasarkan Kategori
                </h2>
                <Link
                  href="/katalog"
                  className="text-xs font-semibold text-[#0D47A1] hover:underline whitespace-nowrap"
                >
                  Semua kategori →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {categories.map(([cat, count]) => (
                  <Link
                    key={cat}
                    href={`/katalog?kategori=${encodeURIComponent(cat)}`}
                    className="group flex flex-col items-center rounded-[12px] border border-[#BBDEFB] bg-[#F5FAFF] px-3 py-4 text-center transition-colors hover:border-[#0D47A1] hover:bg-[#E3F2FD]/60"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFFFF] border border-[#BBDEFB] text-[#0D47A1] group-hover:bg-[#0D47A1] group-hover:text-[#FFFFFF] transition-colors">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="mt-2.5 text-xs font-bold text-[#0B2545] group-hover:text-[#0D47A1] line-clamp-2">
                      {cat}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#425B76] tabular-nums">{count} judul</p>
                  </Link>
                ))}
              </div>
            </section>

            {/* Open Library "About the Project" + Stats Split */}
            <section className="rounded-[14px] border border-[#BBDEFB] bg-[#F0F7FF] p-5 sm:p-7">
              <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <h2 className="font-serif text-xl font-bold text-[#0B2545] sm:text-2xl">
                    Tentang Lapak Baca Bale Literasi
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#425B76]">
                    Inisiatif ruang baca warga yang menghadirkan akses buku secara gratis dan tertib.
                    Setiap pengajuan peminjaman diverifikasi pengurus sebelum serah-terima di lokasi
                    kegiatan akhir pekan.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Link
                      href="/katalog"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#0D47A1] px-5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1565C0]"
                    >
                      <span>Buka Katalog Lengkap</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/#jadwal-lokasi"
                      className="inline-flex min-h-[38px] items-center rounded-full border border-[#90CAF9] bg-[#FFFFFF] px-5 text-xs font-semibold text-[#0D47A1] transition-colors hover:border-[#0D47A1]"
                    >
                      Lokasi &amp; Jadwal
                    </Link>
                  </div>
                </div>

                <dl className="lg:col-span-5 grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-[12px] border border-[#BBDEFB] bg-[#FFFFFF] p-3.5">
                    <dt className="text-[11px] font-medium text-[#425B76]">Total Judul</dt>
                    <dd className="mt-1 font-serif text-2xl font-bold text-[#0D47A1] tabular-nums">
                      {allBooks.length}
                    </dd>
                  </div>
                  <div className="rounded-[12px] border border-[#BBDEFB] bg-[#FFFFFF] p-3.5">
                    <dt className="text-[11px] font-medium text-[#425B76]">Tersedia</dt>
                    <dd className="mt-1 font-serif text-2xl font-bold text-[#2D6A4F] tabular-nums">
                      {totalAvailableCopies}
                    </dd>
                  </div>
                  <div className="rounded-[12px] border border-[#BBDEFB] bg-[#FFFFFF] p-3.5">
                    <dt className="text-[11px] font-medium text-[#425B76]">Batas Aktif</dt>
                    <dd className="mt-1 font-serif text-lg font-bold text-[#0B2545]">
                      1 Buku / HP
                    </dd>
                  </div>
                  <div className="rounded-[12px] border border-[#BBDEFB] bg-[#FFFFFF] p-3.5">
                    <dt className="text-[11px] font-medium text-[#425B76]">Masa Pinjam</dt>
                    <dd className="mt-1 font-serif text-lg font-bold text-[#0B2545]">7 Hari</dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* 4-Step Borrow Procedure */}
            <section id="cara-meminjam" className="scroll-mt-24">
              <div className="mb-3 border-b border-[#BBDEFB] pb-2">
                <h2 className="font-serif text-lg font-bold text-[#0D47A1] sm:text-[21px]">
                  Cara Meminjam Buku
                </h2>
              </div>
              <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((step) => (
                  <li
                    key={step.num}
                    className="rounded-[12px] border border-[#BBDEFB] bg-[#F5FAFF] p-4"
                  >
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0D47A1] font-mono text-xs font-bold text-[#FFFFFF]">
                      {step.num}
                    </span>
                    <h3 className="mt-3 text-sm font-bold text-[#0B2545]">{step.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#425B76]">{step.desc}</p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Schedule, Location & Privacy */}
            <section
              id="jadwal-lokasi"
              className="grid gap-5 border-t border-[#BBDEFB] pt-8 scroll-mt-24 md:grid-cols-2"
            >
              <div className="rounded-[12px] border border-[#BBDEFB] bg-[#F0F7FF] p-5">
                <div className="flex items-center gap-2 text-[#0D47A1]">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <h2 className="font-serif text-lg font-bold text-[#0B2545]">
                    Jadwal &amp; Lokasi Kegiatan
                  </h2>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#0B2545]">
                  {settings.alamat_komunitas}
                </p>
                <dl className="mt-4 divide-y divide-[#DCECFB] border-t border-[#BBDEFB] text-xs">
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#425B76]">Hari</dt>
                    <dd className="font-semibold text-[#0B2545]">{daysText}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#425B76]">Jam (WITA)</dt>
                    <dd className="font-semibold text-[#0B2545] tabular-nums">
                      {settings.jam_mulai}–{settings.jam_selesai} WITA
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#425B76]">Kontak</dt>
                    <dd className="font-semibold text-[#0B2545]">{settings.kontak_publik}</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-[12px] border border-[#BBDEFB] bg-[#F5FAFF] p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[#2D6A4F]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <h2 className="font-serif text-lg font-bold text-[#0B2545]">
                      Privasi Peminjam
                    </h2>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#425B76]">
                    {settings.privasi_ringkas}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#425B76]">
                    Data pribadi peminjam seperti nama lengkap, nomor HP, dan alamat tidak pernah
                    ditampilkan pada halaman publik situs ini.
                  </p>
                </div>
                <p className="mt-4 border-t border-[#DCECFB] pt-3 text-[11px] text-[#425B76]">
                  {settings.masa_simpan_data_note}
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer settings={settings} />
    </div>
  );
}
