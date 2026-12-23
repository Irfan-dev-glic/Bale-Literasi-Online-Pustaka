'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Edit3, Plus, Search } from 'lucide-react';
import type { Book } from '@/types/book';
import { BookAvailability } from './BookAvailability';

interface AdminBooksClientProps {
  initialBooks: Book[];
}

export function AdminBooksClient({ initialBooks }: AdminBooksClientProps) {
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [search, setSearch] = useState('');
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.judul.toLowerCase().includes(q) ||
        b.penulis.toLowerCase().includes(q) ||
        b.kategori.toLowerCase().includes(q) ||
        b.lokasi_rak.toLowerCase().includes(q)
    );
  }, [books, search]);

  async function handleResolveInspection(book: Book, outcome: 'layak' | 'tidak_layak') {
    setInspectingId(book.id);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/books/${book.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resolve_inspection',
          outcome,
          note:
            outcome === 'layak'
              ? 'Dinyatakan layak pinjam setelah pemeriksaan fisik.'
              : 'Dinyatakan tidak layak pinjam dan dikeluarkan dari stok total.',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Gagal memperbarui status pemeriksaan.');
      } else {
        setBooks((prev) => prev.map((b) => (b.id === data.book.id ? data.book : b)));
        setSuccessMsg(`Pemeriksaan buku "${book.judul}" selesai dicatat.`);
        router.refresh();
      }
    } catch {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setInspectingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BBDEFB] pb-5">
        <div>
          <p className="text-sm font-medium text-[#0D47A1]">Inventaris Koleksi</p>
          <h1 className="mt-1 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
            Kelola Buku &amp; Stok
          </h1>
        </div>

        <Link
          href="/admin/buku/tambah"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0D47A1] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Buku</span>
        </Link>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#0D47A1]/40 bg-[#FFFFFF] p-3.5 text-xs font-medium text-[#0D47A1]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D47A1]" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3.5 text-xs text-[#B4443A]">
          {errorMsg}
        </div>
      )}

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#425B76]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul, penulis, kategori, atau lokasi rak..."
          className="h-11 w-full rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] pl-10 pr-4 text-sm text-[#0B2545] focus:border-[#0D47A1] focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#BBDEFB] bg-[#EEF6FD]/60 text-xs text-[#425B76]">
                <th className="px-4 py-3 font-medium">Judul &amp; Penulis</th>
                <th className="px-4 py-3 font-medium">Kategori &amp; Rak</th>
                <th className="px-4 py-3 font-medium">Stok (Tersedia / Total)</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#BBDEFB]">
              {filteredBooks.map((book) => (
                <tr key={book.id} className="hover:bg-[#EEF6FD]/35">
                  <td className="px-4 py-3.5">
                    <p className="font-serif font-semibold text-[#0B2545]">{book.judul}</p>
                    <p className="text-xs text-[#425B76]">
                      {book.penulis}
                      {book.is_featured ? ' · Buku Pilihan' : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#425B76]">
                    <p className="text-[#0B2545]">{book.kategori}</p>
                    <p>{book.lokasi_rak}</p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                    <span className="font-semibold text-[#0B2545]">{book.stok_tersedia}</span>
                    <span className="text-[#425B76]"> / {book.stok_total}</span>
                    {book.stok_perbaikan > 0 && (
                      <div className="mt-1.5 space-y-1">
                        <p className="text-[11px] font-sans text-[#9A5D12]">
                          {book.stok_perbaikan} eksemplar menunggu pemeriksaan
                        </p>
                        <div className="flex flex-wrap gap-1.5 font-sans">
                          <button
                            type="button"
                            disabled={inspectingId === book.id}
                            onClick={() => handleResolveInspection(book, 'layak')}
                            className="rounded-lg border border-[#0D47A1]/40 px-2 py-1 text-[11px] font-medium text-[#0D47A1] hover:bg-[#0D47A1]/10"
                          >
                            Layak (+1)
                          </button>
                          <button
                            type="button"
                            disabled={inspectingId === book.id}
                            onClick={() => handleResolveInspection(book, 'tidak_layak')}
                            className="rounded-lg border border-[#B4443A]/40 px-2 py-1 text-[11px] font-medium text-[#B4443A] hover:bg-[#B4443A]/10"
                          >
                            Tidak Layak (-1)
                          </button>
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <BookAvailability
                      status={book.status}
                      stokTersedia={book.stok_tersedia}
                      stokTotal={book.stok_total}
                    />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link
                      href={`/admin/buku/${book.id}/edit`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#BBDEFB] px-3 text-xs font-medium text-[#0D47A1] hover:border-[#0D47A1]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Link>
                  </td>
                </tr>
              ))}
              {filteredBooks.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#425B76]">
                    Belum ada buku yang sesuai pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
