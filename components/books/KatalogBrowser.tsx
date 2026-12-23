'use client';

import { useMemo, useState } from 'react';
import type { Book } from '@/types/book';
import { BookCard } from './BookCard';
import {
  AVAILABILITY_LABELS,
  BookFilter,
  SORT_LABELS,
  type AvailabilityFilter,
  type SortOption,
  type ViewMode,
} from './BookFilter';

interface KatalogBrowserProps {
  books: Book[];
  initialSearch?: string;
  initialCategory?: string;
  initialAvailability?: AvailabilityFilter;
}

export function KatalogBrowser({
  books,
  initialSearch = '',
  initialCategory = 'semua',
  initialAvailability = 'semua',
}: KatalogBrowserProps) {
  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'semua');
  const [availability, setAvailability] = useState<AvailabilityFilter>(initialAvailability);
  const [sortBy, setSortBy] = useState<SortOption>('pilihan');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const categoryEntries = useMemo(() => {
    const counts = new Map<string, number>();
    books.forEach((b) => counts.set(b.kategori, (counts.get(b.kategori) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'id'));
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = books.filter((book) => {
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

    const sorted = [...list];
    if (sortBy === 'judul_asc') {
      sorted.sort((a, b) => a.judul.localeCompare(b.judul, 'id'));
    } else if (sortBy === 'stok_desc') {
      sorted.sort(
        (a, b) => b.stok_tersedia - a.stok_tersedia || a.judul.localeCompare(b.judul, 'id')
      );
    } else if (sortBy === 'tahun_desc') {
      sorted.sort(
        (a, b) => (b.tahun_terbit ?? 0) - (a.tahun_terbit ?? 0) || a.judul.localeCompare(b.judul, 'id')
      );
    } else {
      sorted.sort(
        (a, b) => Number(b.is_featured) - Number(a.is_featured) || a.judul.localeCompare(b.judul, 'id')
      );
    }

    return sorted;
  }, [books, search, selectedCategory, availability, sortBy]);

  const activeFilterCount =
    (availability !== 'semua' ? 1 : 0) +
    (selectedCategory !== 'semua' ? 1 : 0) +
    (sortBy !== 'pilihan' ? 1 : 0);

  const hasAnyFilter = Boolean(search) || activeFilterCount > 0;

  function resetAll() {
    setSearch('');
    setSelectedCategory('semua');
    setAvailability('semua');
    setSortBy('pilihan');
  }

  return (
    <div className="space-y-5">
      <BookFilter
        totalBooks={books.length}
        categoryEntries={categoryEntries}
        search={search}
        onSearchChange={setSearch}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        availability={availability}
        onAvailabilityChange={setAvailability}
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        hasAnyFilter={hasAnyFilter}
        activeFilterCount={activeFilterCount}
        onReset={resetAll}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BBDEFB] pb-2.5 text-xs text-[#425B76]">
        <p className="tabular-nums">
          Menampilkan <strong className="text-[#0B2545]">{filteredBooks.length}</strong> dari{' '}
          {books.length} judul
          {availability !== 'semua' ? ` · ${AVAILABILITY_LABELS[availability]}` : ''}
          {selectedCategory !== 'semua' ? ` · ${selectedCategory}` : ''}
          {sortBy !== 'pilihan' ? ` · Urut: ${SORT_LABELS[sortBy]}` : ''}
        </p>
        {hasAnyFilter && (
          <button
            type="button"
            onClick={resetAll}
            className="font-semibold text-[#0D47A1] hover:underline"
          >
            Atur ulang filter
          </button>
        )}
      </div>

      {filteredBooks.length === 0 ? (
        <div className="rounded-[12px] border border-[#BBDEFB] bg-[#F5FAFF] p-10 text-center">
          <p className="font-serif text-lg font-bold text-[#0B2545]">
            Tidak ada buku yang cocok dengan pencarian Anda
          </p>
          <p className="mt-1.5 text-xs text-[#425B76]">
            Coba ubah kata kunci, pilih kategori lain, atau tampilkan seluruh koleksi.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-4 inline-flex min-h-[38px] items-center justify-center rounded-full bg-[#0D47A1] px-5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
          >
            Tampilkan semua koleksi
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} viewMode="grid" />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[#DCECFB] rounded-[12px] border border-[#BBDEFB] bg-[#FFFFFF]">
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} viewMode="list" />
          ))}
        </div>
      )}
    </div>
  );
}
