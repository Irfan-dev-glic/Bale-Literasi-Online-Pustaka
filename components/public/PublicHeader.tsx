'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BookOpen, Menu, Search, X } from 'lucide-react';

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Beranda' },
    { href: '/katalog', label: 'Katalog' },
    { href: '/#cara-meminjam', label: 'Aturan Pinjam' },
    { href: '/#jadwal-lokasi', label: 'Jadwal' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#90CAF9] bg-[#FFFFFF]/95 backdrop-blur-md">
      {/* Main Open Library Header Row */}
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Stacked Open Library-style Brand Wordmark */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#0B2545] whitespace-nowrap shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0D47A1] text-[#FFFFFF]">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[17px] font-bold tracking-tight text-[#0D47A1]">
              Lapak Baca
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#425B76]">
              Bale Literasi
            </span>
          </span>
        </Link>

        {/* Elliptical Navbar Pill Bar */}
        <nav
          aria-label="Navigasi utama"
          className="hidden lg:flex items-center gap-0.5 rounded-full border border-[#BBDEFB] bg-[#F5FAFF] p-1"
        >
          {navLinks.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : !item.href.startsWith('/#') && pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#0D47A1] text-[#FFFFFF]'
                    : 'text-[#425B76] hover:bg-[#E3F2FD] hover:text-[#0D47A1]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Signature Open Library Combined Elliptical Search Bar */}
        <form
          action="/katalog"
          method="GET"
          className="hidden md:flex flex-1 max-w-md items-center overflow-hidden rounded-full border border-[#90CAF9] bg-[#F5FAFF] p-0.5 focus-within:border-[#0D47A1] focus-within:bg-[#FFFFFF]"
        >
          <select
            name="status"
            aria-label="Filter status pencarian"
            defaultValue=""
            className="h-8 shrink-0 rounded-l-full border-r border-[#BBDEFB] bg-transparent pl-3.5 pr-2 text-xs font-semibold text-[#0B2545] focus:outline-none cursor-pointer"
          >
            <option value="">Semua</option>
            <option value="tersedia">Tersedia</option>
            <option value="habis">Habis</option>
          </select>
          <input
            type="search"
            name="q"
            placeholder="Cari judul, penulis, ISBN..."
            aria-label="Cari buku dalam katalog"
            className="h-8 min-w-0 flex-1 bg-transparent px-3 text-xs text-[#0B2545] placeholder:text-[#425B76]/80 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Cari buku"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0D47A1] text-[#FFFFFF] transition-colors hover:bg-[#1565C0]"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/admin/login"
            className="hidden sm:inline-flex min-h-[36px] items-center rounded-full border border-[#0D47A1] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#0D47A1] transition-colors hover:bg-[#0D47A1] hover:text-[#FFFFFF] whitespace-nowrap"
          >
            Masuk Admin
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#90CAF9] bg-[#F5FAFF] text-[#0D47A1] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-[#BBDEFB] bg-[#FFFFFF] px-4 py-4 lg:hidden">
          <form
            action="/katalog"
            method="GET"
            className="mb-3 flex items-center overflow-hidden rounded-full border border-[#90CAF9] bg-[#F5FAFF] p-1 md:hidden"
          >
            <input
              type="search"
              name="q"
              placeholder="Cari judul buku, penulis..."
              aria-label="Cari buku dalam katalog"
              className="h-9 min-w-0 flex-1 bg-transparent pl-3.5 pr-2 text-sm text-[#0B2545] placeholder:text-[#425B76]/75 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Cari"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0D47A1] text-[#FFFFFF]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <nav className="flex flex-col gap-1.5">
            {navLinks.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : !item.href.startsWith('/#') && pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-[42px] items-center rounded-full px-4 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#0D47A1] text-[#FFFFFF]'
                      : 'text-[#0B2545] hover:bg-[#EEF6FD] hover:text-[#0D47A1]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/admin/login"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1 flex min-h-[42px] items-center justify-center rounded-full border border-[#0D47A1] px-4 text-sm font-semibold text-[#0D47A1] sm:hidden"
            >
              Masuk Admin
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
