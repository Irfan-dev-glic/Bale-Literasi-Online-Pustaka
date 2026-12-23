'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { Book } from '@/types/database';
import { BookCoverVisual } from './BookCoverVisual';
import { BookStatusText } from './BookStatusText';

interface KatalogBrowserProps {
  books: Book[];
  initialSearch?: string;
  initialCategory?: string;
  initialAvailability?: AvailabilityFilter;
}

type AvailabilityFilter = 'semua' | 'tersedia' | 'habis' | 'perbaikan';
type SortOption = 'pilihan' | 'judul_asc' | 'stok_desc' | 'tahun_desc';
type ViewMode = 'grid' | 'list';

const AVAILABILITY_LABELS: Record<AvailabilityFilter, string> = {
  semua: 'Semua',
  tersedia: 'Tersedia',
  habis: 'Stok Habis',
  perbaikan: 'Perbaikan',
};

const SORT_LABELS: Record<SortOption, string> = {
  pilihan: 'Buku Pilihan',
  judul_asc: 'Judul (A–Z)',
  stok_desc: 'Stok Terbanyak',
  tahun_desc: 'Tahun Terbaru',
};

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
  const [filterOpen, setFilterOpen] = useState(false);

  const filterWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (filterWrapRef.current && !filterWrapRef.current.contains(event.target as Node)) {
        setFilterOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setFilterOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [filterOpen]);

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
      {/* Compact Toolbar: Search + 1 Filter Button + View Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#425B76]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul buku, penulis, kategori, atau ISBN..."
            aria-label="Cari buku dalam katalog"
            className="h-11 w-full rounded-full border border-[#90CAF9] bg-[#F5FAFF] pl-10 pr-10 text-sm text-[#0B2545] placeholder:text-[#425B76]/75 focus:border-[#0D47A1] focus:bg-[#FFFFFF] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#425B76] hover:bg-[#E3F2FD] hover:text-[#0B2545]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          {/* Single Compact Filter Button */}
          <div ref={filterWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((prev) => !prev)}
              aria-expanded={filterOpen}
              aria-controls="catalog-filter-panel"
              className={`inline-flex h-11 items-center gap-2 rounded-full border px-5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filterOpen || activeFilterCount > 0
                  ? 'border-[#0D47A1] bg-[#0D47A1] text-[#FFFFFF]'
                  : 'border-[#90CAF9] bg-[#FFFFFF] text-[#0B2545] hover:border-[#0D47A1] hover:text-[#0D47A1]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>

            {filterOpen && (
              <div
                id="catalog-filter-panel"
                role="dialog"
                aria-label="Filter dan urutkan katalog"
                className="fixed inset-x-4 top-28 z-40 rounded-[16px] border border-[#90CAF9] bg-[#FFFFFF] p-4 shadow-sm sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80"
              >
                <div className="flex items-center justify-between border-b border-[#BBDEFB] pb-2.5">
                  <h2 className="text-xs font-bold text-[#0B2545]">Filter &amp; Urutkan</h2>
                  <button
                    type="button"
                    onClick={() => setFilterOpen(false)}
                    aria-label="Tutup filter"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#425B76] hover:bg-[#EEF6FD] hover:text-[#0B2545]"
                  >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3.5 space-y-4">
                    <div>
                      <p className="text-[11px] font-semibold text-[#425B76]">Ketersediaan</p>
                      <div
                        className="mt-1.5 grid grid-cols-2 gap-1.5"
                        role="group"
                        aria-label="Filter ketersediaan"
                      >
                        {(Object.keys(AVAILABILITY_LABELS) as AvailabilityFilter[]).map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setAvailability(id)}
                            className={`min-h-[34px] rounded-full border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                              availability === id
                                ? 'border-[#0D47A1] bg-[#0D47A1] text-[#FFFFFF]'
                                : 'border-[#BBDEFB] bg-[#F5FAFF] text-[#0B2545] hover:border-[#0D47A1]'
                            }`}
                          >
                            {AVAILABILITY_LABELS[id]}
                          </button>
                        ))}
                      </div>
                    </div>

                  <div>
                    <label
                      htmlFor="filter-kategori"
                      className="block text-[11px] font-semibold text-[#425B76]"
                    >
                      Kategori
                    </label>
                    <select
                      id="filter-kategori"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="mt-1.5 h-9 w-full rounded-full border border-[#90CAF9] bg-[#F5FAFF] px-3.5 text-xs text-[#0B2545] focus:border-[#0D47A1] focus:outline-none"
                    >
                      <option value="semua">Semua Kategori ({books.length})</option>
                      {categoryEntries.map(([cat, count]) => (
                        <option key={cat} value={cat}>
                          {cat} ({count})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="filter-urutkan"
                      className="block text-[11px] font-semibold text-[#425B76]"
                    >
                      Urutkan
                    </label>
                    <select
                      id="filter-urutkan"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="mt-1.5 h-9 w-full rounded-full border border-[#90CAF9] bg-[#F5FAFF] px-3.5 text-xs text-[#0B2545] focus:border-[#0D47A1] focus:outline-none"
                    >
                      {(Object.keys(SORT_LABELS) as SortOption[]).map((id) => (
                        <option key={id} value={id}>
                          {SORT_LABELS[id]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#BBDEFB] pt-3">
                  <button
                    type="button"
                    onClick={resetAll}
                    disabled={!hasAnyFilter}
                    className="text-xs font-medium text-[#425B76] hover:text-[#0D47A1] disabled:opacity-40"
                  >
                    Atur ulang
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterOpen(false)}
                    className="inline-flex min-h-[34px] items-center rounded-full bg-[#0D47A1] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
                  >
                    Terapkan
                  </button>
                </div>
              </div>
            )}
          </div>

          <div
            role="group"
            aria-label="Mode tampilan"
            className="flex items-center overflow-hidden rounded-full border border-[#90CAF9] bg-[#FFFFFF] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Tampilan grid"
              aria-pressed={viewMode === 'grid'}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#0D47A1] text-[#FFFFFF]'
                  : 'text-[#425B76] hover:bg-[#EEF6FD]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Tampilan daftar"
              aria-pressed={viewMode === 'list'}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#0D47A1] text-[#FFFFFF]'
                  : 'text-[#425B76] hover:bg-[#EEF6FD]'
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Result Count Bar */}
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

      {/* Empty State */}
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
          {filteredBooks.map((book) => {
            const canBorrow = book.status === 'tersedia' && book.stok_tersedia > 0;
            return (
              <Link
                key={book.id}
                href={`/buku/${book.slug}`}
                className="group flex flex-col justify-between rounded-[12px] border border-[#BBDEFB] bg-[#F5FAFF] p-3 transition-colors hover:border-[#0D47A1] hover:bg-[#FFFFFF]"
              >
                <div>
                  <BookCoverVisual
                    judul={book.judul}
                    penulis={book.penulis}
                    kategori={book.kategori}
                    coverUrl={book.cover_url}
                    size="md"
                  />
                  <h2 className="mt-3 font-serif text-base font-bold leading-snug text-[#0B2545] group-hover:text-[#0D47A1] line-clamp-2">
                    {book.judul}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#425B76] truncate">{book.penulis}</p>
                  <p className="mt-1 text-[11px] text-[#425B76] tabular-nums">
                    {book.tahun_terbit ?? '—'} · Stok {book.stok_tersedia}/{book.stok_total}
                  </p>
                </div>

                <div className="mt-3 border-t border-[#DCECFB] pt-2.5">
                  <span
                    className={`block w-full rounded-full py-1.5 text-center text-xs font-semibold transition-colors ${
                      canBorrow
                        ? 'bg-[#0D47A1] text-[#FFFFFF] group-hover:bg-[#1565C0]'
                        : 'border border-[#90CAF9] bg-[#E3F2FD] text-[#425B76]'
                    }`}
                  >
                    {canBorrow
                      ? 'Ajukan Pinjam'
                      : book.status === 'dalam_perbaikan'
                        ? 'Perbaikan'
                        : 'Stok Habis'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-[#DCECFB] rounded-[12px] border border-[#BBDEFB] bg-[#FFFFFF]">
          {filteredBooks.map((book) => (
            <Link
              key={book.id}
              href={`/buku/${book.slug}`}
              className="group flex flex-col gap-3 p-4 transition-colors hover:bg-[#F5FAFF] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="shrink-0">
                  <BookCoverVisual
                    judul={book.judul}
                    penulis={book.penulis}
                    kategori={book.kategori}
                    coverUrl={book.cover_url}
                    size="sm"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-serif text-base font-bold text-[#0B2545] group-hover:text-[#0D47A1] line-clamp-1">
                    {book.judul}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#425B76]">
                    {book.penulis} · {book.kategori}
                    {book.tahun_terbit ? ` · ${book.tahun_terbit}` : ''}
                  </p>
                  <p className="mt-1 text-[11px] text-[#425B76]">{book.lokasi_rak}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                <BookStatusText
                  status={book.status}
                  stokTersedia={book.stok_tersedia}
                  stokTotal={book.stok_total}
                />
                <span className="text-xs font-semibold text-[#0D47A1] group-hover:underline">
                  Lihat detail →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
