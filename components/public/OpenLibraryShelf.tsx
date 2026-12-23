'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Book } from '@/types/database';
import { BookCoverVisual } from './BookCoverVisual';

interface OpenLibraryShelfProps {
  title: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  books: Book[];
  accentTitle?: boolean;
}

export function OpenLibraryShelf({
  title,
  viewAllHref = '/katalog',
  viewAllLabel = 'Lihat semua',
  books,
}: OpenLibraryShelfProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (books.length === 0) return null;

  function scrollByDirection(dir: -1 | 1) {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.72), behavior: 'smooth' });
  }

  return (
    <section aria-label={title} className="space-y-3">
      {/* Classic Open Library section heading */}
      <div className="flex items-baseline justify-between gap-4 px-0.5">
        <Link
          href={viewAllHref}
          className="font-serif text-lg font-bold text-[#0D47A1] hover:underline sm:text-[21px]"
        >
          {title}
        </Link>
        <Link
          href={viewAllHref}
          className="text-xs font-semibold text-[#0D47A1] hover:underline whitespace-nowrap shrink-0"
        >
          {viewAllLabel} →
        </Link>
      </div>

      {/* Framed horizontal scrolling shelf with circular prev/next arrows */}
      <div className="relative rounded-[14px] border border-[#BBDEFB] bg-[#F5FAFF] px-3 py-5 sm:px-5">
        {/* Left Arrow */}
        <button
          type="button"
          onClick={() => scrollByDirection(-1)}
          aria-label={`Geser ${title} ke kiri`}
          className="hidden sm:flex absolute -left-3.5 top-[42%] z-10 h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#90CAF9] bg-[#FFFFFF] text-[#0D47A1] shadow-sm transition-colors hover:border-[#0D47A1] hover:bg-[#0D47A1] hover:text-[#FFFFFF]"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Scroll Track */}
        <div
          ref={scrollerRef}
          className="flex gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {books.map((book) => {
            const canBorrow = book.status === 'tersedia' && book.stok_tersedia > 0;
            return (
              <div
                key={book.id}
                className="group flex w-[148px] shrink-0 flex-col justify-between sm:w-[162px]"
              >
                <Link href={`/buku/${book.slug}`} className="block">
                  <div className="transition-transform duration-150 group-hover:-translate-y-0.5">
                    <BookCoverVisual
                      judul={book.judul}
                      penulis={book.penulis}
                      kategori={book.kategori}
                      coverUrl={book.cover_url}
                      size="shelf"
                    />
                  </div>
                  <h3 className="mt-2.5 text-center font-serif text-[13px] font-bold leading-snug text-[#0B2545] group-hover:text-[#0D47A1] line-clamp-2">
                    {book.judul}
                  </h3>
                  <p className="mt-0.5 text-center text-[11px] text-[#425B76] truncate">
                    {book.penulis}
                  </p>
                </Link>

                <div className="mt-2.5">
                  <Link
                    href={`/buku/${book.slug}`}
                    className={`block w-full rounded-full py-1.5 text-center text-xs font-semibold transition-colors ${
                      canBorrow
                        ? 'bg-[#0D47A1] text-[#FFFFFF] hover:bg-[#1565C0]'
                        : 'border border-[#90CAF9] bg-[#FFFFFF] text-[#425B76] hover:border-[#0D47A1] hover:text-[#0D47A1]'
                    }`}
                  >
                    {canBorrow
                      ? 'Pinjam'
                      : book.status === 'dalam_perbaikan'
                        ? 'Perbaikan'
                        : 'Lihat'}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Arrow */}
        <button
          type="button"
          onClick={() => scrollByDirection(1)}
          aria-label={`Geser ${title} ke kanan`}
          className="hidden sm:flex absolute -right-3.5 top-[42%] z-10 h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#90CAF9] bg-[#FFFFFF] text-[#0D47A1] shadow-sm transition-colors hover:border-[#0D47A1] hover:bg-[#0D47A1] hover:text-[#FFFFFF]"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
