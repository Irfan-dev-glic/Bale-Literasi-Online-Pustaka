'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { Book } from '@/types/database';
import { BookCoverVisual } from './BookCoverVisual';
import { BookStatusText } from './BookStatusText';

interface KatalogBrowserProps {
  books: Book[];
  initialSearch?: string;
}

type AvailabilityFilter = 'semua' | 'tersedia' | 'habis' | 'perbaikan';

export function KatalogBrowser({ books, initialSearch = '' }: KatalogBrowserProps) {
  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>('semua');
  const [availability, setAvailability] = useState<AvailabilityFilter>('semua');

  const categories = useMemo(() => {
    const set = new Set<string>();
    books.forEach((b) => set.add(b.kategori));
    return ['semua', ...Array.from(set).sort()];
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((book) => {
      if (selectedCategory !== 'semua' && book.kategori !== selectedCategory) {
        return false;
      }

      if (availability === 'tersedia') {
        if (!(book.status === 'tersedia' && book.stok_tersedia > 0)) return false;
      } else if (availability === 'habis') {
        if (!(book.status === 'tersedia' && book.stok_tersedia === 0)) return false;
      } else if (availability === 'perbaikan') {
        if (book.status !== 'dalam_perbaikan') return false;
      }

      if (q) {
        const hay = `${book.judul} ${book.penulis} ${book.kategori} ${book.isbn ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [books, search, selectedCategory, availability]);

  const availabilityTabs: { id: AvailabilityFilter; label: string }[] = [
    { id: 'semua', label: 'Semua Buku' },
    { id: 'tersedia', label: 'Tersedia' },
    { id: 'habis', label: 'Stok Habis' },
    { id: 'perbaikan', label: 'Dalam Perbaikan' },
  ];

  return (
    <div className="space-y-6">
      {/* Bar Pencarian & Filter */}
      <div className="rounded-xl border border-[#90CAF9] bg-[#FFFFFF] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#425B76]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul buku, penulis, kategori, atau ISBN..."
              aria-label="Cari buku dalam katalog"
              className="h-11 w-full rounded-lg border border-[#90CAF9] bg-[#E3F2FD]/45 pl-10 pr-10 text-sm text-[#0B2545] placeholder:text-[#425B76] focus:border-[#2196F3] focus:bg-[#FFFFFF] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#425B76] hover:text-[#0D47A1]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Segmented control ketersediaan */}
          <div
            role="group"
            aria-label="Filter ketersediaan"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-[#90CAF9] bg-[#E3F2FD]/70 p-1"
          >
            {availabilityTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAvailability(tab.id)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  availability === tab.id
                    ? 'bg-[#0D47A1] text-[#FFFFFF]'
                    : 'text-[#425B76] hover:text-[#0D47A1]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Kategori */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#90CAF9]/80 pt-4">
          <span className="text-xs font-semibold text-[#425B76] mr-1">Kategori:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#2196F3] text-[#FFFFFF]'
                  : 'border border-[#90CAF9] bg-[#FFFFFF] text-[#425B76] hover:border-[#2196F3] hover:text-[#0D47A1]'
              }`}
            >
              {cat === 'semua' ? 'Semua Kategori' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Ringkasan Hasil */}
      <div className="flex items-center justify-between text-xs text-[#425B76]">
        <p className="tabular-nums">
          Menampilkan <strong className="font-semibold text-[#0B2545]">{filteredBooks.length}</strong>{' '}
          dari {books.length} judul koleksi
        </p>
        {(search || selectedCategory !== 'semua' || availability !== 'semua') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('semua');
              setAvailability('semua');
            }}
            className="font-semibold text-[#0D47A1] hover:underline"
          >
            Atur ulang filter
          </button>
        )}
      </div>

      {/* Daftar Buku */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-xl border border-[#90CAF9] bg-[#FFFFFF] p-10 text-center">
          <p className="font-sans text-lg font-bold text-[#0B2545]">
            Tidak ada buku yang cocok dengan pencarian Anda
          </p>
          <p className="mt-2 text-sm text-[#425B76]">
            Coba ubah kata kunci, pilih kategori lain, atau tampilkan seluruh buku.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('semua');
              setAvailability('semua');
            }}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0D47A1] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF]"
          >
            Tampilkan Semua Koleksi
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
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
                  <h2 className="mt-1 font-serif text-base font-semibold leading-snug text-[#0B2545] group-hover:text-[#0D47A1] line-clamp-2">
                    {book.judul}
                  </h2>
                  <p className="mt-1 text-xs text-[#425B76] truncate">{book.penulis}</p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#90CAF9]/70 pt-2.5">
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
      )}
    </div>
  );
}
