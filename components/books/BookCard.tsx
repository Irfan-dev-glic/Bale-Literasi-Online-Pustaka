import Link from 'next/link';
import type { Book } from '@/types/book';
import { BookCoverVisual } from './BookCoverVisual';
import { BookAvailability } from './BookAvailability';

interface BookCardProps {
  book: Book;
  viewMode?: 'grid' | 'list';
}

export function BookCard({ book, viewMode = 'grid' }: BookCardProps) {
  const canBorrow = book.status === 'tersedia' && book.stok_tersedia > 0;

  if (viewMode === 'list') {
    return (
      <Link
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
          <BookAvailability
            status={book.status}
            stokTersedia={book.stok_tersedia}
            stokTotal={book.stok_total}
          />
          <span className="text-xs font-semibold text-[#0D47A1] group-hover:underline">
            Lihat detail →
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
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
}
