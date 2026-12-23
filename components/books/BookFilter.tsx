'use client';

import { useEffect, useRef, useState } from 'react';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';

export type AvailabilityFilter = 'semua' | 'tersedia' | 'habis' | 'perbaikan';
export type SortOption = 'pilihan' | 'judul_asc' | 'stok_desc' | 'tahun_desc';
export type ViewMode = 'grid' | 'list';

export const AVAILABILITY_LABELS: Record<AvailabilityFilter, string> = {
  semua: 'Semua',
  tersedia: 'Tersedia',
  habis: 'Stok Habis',
  perbaikan: 'Perbaikan',
};

export const SORT_LABELS: Record<SortOption, string> = {
  pilihan: 'Buku Pilihan',
  judul_asc: 'Judul (A–Z)',
  stok_desc: 'Stok Terbanyak',
  tahun_desc: 'Tahun Terbaru',
};

interface BookFilterProps {
  totalBooks: number;
  categoryEntries: [string, number][];
  search: string;
  onSearchChange: (val: string) => void;
  selectedCategory: string;
  onCategoryChange: (val: string) => void;
  availability: AvailabilityFilter;
  onAvailabilityChange: (val: AvailabilityFilter) => void;
  sortBy: SortOption;
  onSortChange: (val: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (val: ViewMode) => void;
  hasAnyFilter: boolean;
  activeFilterCount: number;
  onReset: () => void;
}

export function BookFilter({
  totalBooks,
  categoryEntries,
  search,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  availability,
  onAvailabilityChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  hasAnyFilter,
  activeFilterCount,
  onReset,
}: BookFilterProps) {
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

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#425B76]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari judul buku, penulis, kategori, atau ISBN..."
          aria-label="Cari buku dalam katalog"
          className="h-11 w-full rounded-full border border-[#90CAF9] bg-[#F5FAFF] pl-10 pr-10 text-sm text-[#0B2545] placeholder:text-[#425B76]/75 focus:border-[#0D47A1] focus:bg-[#FFFFFF] focus:outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Hapus pencarian"
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#425B76] hover:bg-[#E3F2FD] hover:text-[#0B2545]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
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
                        onClick={() => onAvailabilityChange(id)}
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
                    onChange={(e) => onCategoryChange(e.target.value)}
                    className="mt-1.5 h-9 w-full rounded-full border border-[#90CAF9] bg-[#F5FAFF] px-3.5 text-xs text-[#0B2545] focus:border-[#0D47A1] focus:outline-none"
                  >
                    <option value="semua">Semua Kategori ({totalBooks})</option>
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
                    onChange={(e) => onSortChange(e.target.value as SortOption)}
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
                  onClick={onReset}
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
            onClick={() => onViewModeChange('grid')}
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
            onClick={() => onViewModeChange('list')}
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
  );
}
