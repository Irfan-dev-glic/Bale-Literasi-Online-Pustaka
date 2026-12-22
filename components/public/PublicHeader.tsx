'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Beranda' },
    { href: '/katalog', label: 'Katalog' },
    { href: '/#cara-meminjam', label: 'Cara Pinjam' },
    { href: '/#jadwal-lokasi', label: 'Jadwal & Lokasi' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#90CAF9]/80 bg-[#FFFFFF]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line typographic wordmark */}
        <Link
          href="/"
          className="font-sans text-base font-bold tracking-tight text-[#0D47A1] whitespace-nowrap shrink-0 sm:text-lg"
        >
          Lapak Baca — Bale Literasi
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#425B76]"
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
                className={`whitespace-nowrap shrink-0 py-1.5 transition-colors hover:text-[#0D47A1] ${
                  isActive
                    ? 'text-[#0D47A1] underline decoration-[#2196F3] decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/katalog"
            className="hidden sm:inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#0D47A1] px-4 py-2 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1565C0] whitespace-nowrap shrink-0"
          >
            <span>Jelajahi Katalog</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#90CAF9] bg-[#E3F2FD]/50 text-[#0D47A1] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-[#90CAF9] bg-[#FFFFFF] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#0B2545] hover:bg-[#E3F2FD]"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-[#90CAF9] pt-3">
              <Link
                href="/katalog"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0D47A1] px-4 text-sm font-semibold text-[#FFFFFF]"
              >
                <span>Jelajahi Katalog</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
