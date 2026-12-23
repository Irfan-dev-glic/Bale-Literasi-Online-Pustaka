'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { Book, BookStatus } from '@/types/database';
import { BookStatusText } from '@/components/public/BookStatusText';

interface AdminBooksClientProps {
  initialBooks: Book[];
}

interface BookFormState {
  id?: string;
  judul: string;
  slug: string;
  penulis: string;
  penerbit: string;
  tahun_terbit: string;
  kategori: string;
  isbn: string;
  sinopsis: string;
  cover_url: string;
  lokasi_rak: string;
  stok_total: number;
  stok_tersedia: number;
  stok_perbaikan: number;
  status: BookStatus;
  is_featured: boolean;
}

const EMPTY_FORM: BookFormState = {
  judul: '',
  slug: '',
  penulis: '',
  penerbit: '',
  tahun_terbit: '',
  kategori: 'Sastra & Fiksi',
  isbn: '',
  sinopsis: '',
  cover_url: '',
  lokasi_rak: 'Rak Utama',
  stok_total: 1,
  stok_tersedia: 1,
  stok_perbaikan: 0,
  status: 'tersedia',
  is_featured: false,
};

export function AdminBooksClient({ initialBooks }: AdminBooksClientProps) {
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BookFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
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

  function openCreate() {
    setForm(EMPTY_FORM);
    setErrorMsg(null);
    setModalOpen(true);
  }

  function openEdit(book: Book) {
    setForm({
      id: book.id,
      judul: book.judul,
      slug: book.slug,
      penulis: book.penulis,
      penerbit: book.penerbit ?? '',
      tahun_terbit: book.tahun_terbit ? String(book.tahun_terbit) : '',
      kategori: book.kategori,
      isbn: book.isbn ?? '',
      sinopsis: book.sinopsis ?? '',
      cover_url: book.cover_url ?? '',
      lokasi_rak: book.lokasi_rak,
      stok_total: book.stok_total,
      stok_tersedia: book.stok_tersedia,
      stok_perbaikan: book.stok_perbaikan,
      status: book.status,
      is_featured: book.is_featured,
    });
    setErrorMsg(null);
    setModalOpen(true);
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setErrorMsg(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/books/upload-cover', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Gagal mengunggah sampul.');
      } else {
        setForm((prev) => ({ ...prev, cover_url: data.url }));
      }
    } catch {
      setErrorMsg('Gagal mengunggah sampul ke server.');
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSaveBook(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload = {
      judul: form.judul,
      slug: form.slug || undefined,
      penulis: form.penulis,
      penerbit: form.penerbit || null,
      tahun_terbit: form.tahun_terbit ? Number(form.tahun_terbit) : null,
      kategori: form.kategori,
      isbn: form.isbn || null,
      sinopsis: form.sinopsis || null,
      cover_url: form.cover_url || null,
      lokasi_rak: form.lokasi_rak,
      stok_total: Number(form.stok_total),
      stok_tersedia: Number(form.stok_tersedia),
      stok_perbaikan: Number(form.stok_perbaikan),
      status: form.status,
      is_featured: form.is_featured,
    };

    try {
      const isEdit = Boolean(form.id);
      const res = await fetch(isEdit ? `/api/admin/books/${form.id}` : '/api/admin/books', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Gagal menyimpan data buku.');
        setSaving(false);
        return;
      }

      if (isEdit) {
        setBooks((prev) => prev.map((b) => (b.id === data.book.id ? data.book : b)));
        setSuccessMsg(`Buku "${data.book.judul}" diperbarui.`);
      } else {
        setBooks((prev) => [data.book, ...prev]);
        setSuccessMsg(`Buku "${data.book.judul}" ditambahkan.`);
      }
      setModalOpen(false);
      router.refresh();
    } catch {
      setErrorMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  }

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

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0D47A1] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1565C0]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Buku</span>
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#0D47A1]/40 bg-[#FFFFFF] p-3.5 text-xs font-medium text-[#0D47A1]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D47A1]" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && !modalOpen && (
        <div className="rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3.5 text-xs text-[#B4443A]">
          {errorMsg}
        </div>
      )}

      {/* Pencarian */}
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

      {/* Tabel Buku */}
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
                    <BookStatusText
                      status={book.status}
                      stokTersedia={book.stok_tersedia}
                      stokTotal={book.stok_total}
                    />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(book)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#BBDEFB] px-3 text-xs font-medium text-[#0D47A1] hover:border-[#0D47A1]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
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

      {/* Modal Tambah/Edit Buku */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? 'Edit Buku' : 'Tambah Buku'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between border-b border-[#BBDEFB] pb-4">
              <h2 className="font-sans text-xl font-bold tracking-tight text-[#0B2545]">
                {form.id ? 'Edit Data Buku' : 'Tambah Buku Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup modal"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#BBDEFB] text-[#425B76] hover:text-[#0D47A1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0B2545]">Judul Buku *</label>
                  <input
                    required
                    value={form.judul}
                    onChange={(e) => setForm({ ...form, judul: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">Penulis *</label>
                  <input
                    required
                    value={form.penulis}
                    onChange={(e) => setForm({ ...form, penulis: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">Kategori *</label>
                  <input
                    required
                    value={form.kategori}
                    onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">Penerbit</label>
                  <input
                    value={form.penerbit}
                    onChange={(e) => setForm({ ...form, penerbit: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">Tahun Terbit</label>
                  <input
                    type="number"
                    min={1800}
                    max={2100}
                    value={form.tahun_terbit}
                    onChange={(e) => setForm({ ...form, tahun_terbit: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">ISBN</label>
                  <input
                    value={form.isbn}
                    onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">Lokasi Rak *</label>
                  <input
                    required
                    value={form.lokasi_rak}
                    onChange={(e) => setForm({ ...form, lokasi_rak: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">Stok Total *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.stok_total}
                    onChange={(e) => setForm({ ...form, stok_total: Number(e.target.value) })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Stok Tersedia *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.stok_tersedia}
                    onChange={(e) => setForm({ ...form, stok_tersedia: Number(e.target.value) })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Stok Perbaikan
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stok_perbaikan}
                    onChange={(e) => setForm({ ...form, stok_perbaikan: Number(e.target.value) })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B2545]">Status Buku</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as BookStatus })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
                  >
                    <option value="tersedia">Tersedia</option>
                    <option value="dalam_perbaikan">Dalam Perbaikan</option>
                    <option value="nonaktif">Nonaktif (disembunyikan dari katalog)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0B2545]">
                    Sampul Buku (Upload ke Supabase Storage atau URL)
                  </label>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <input
                      value={form.cover_url}
                      onChange={(e) => setForm({ ...form, cover_url: e.target.value })}
                      placeholder="https://..."
                      className="h-10 flex-1 rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-xs font-mono"
                    />
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] px-3 text-xs font-medium text-[#0D47A1] hover:border-[#0D47A1]">
                      {uploadingCover ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>{uploadingCover ? 'Mengunggah...' : 'Unggah Gambar'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleCoverUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0B2545]">Sinopsis</label>
                  <textarea
                    rows={3}
                    value={form.sinopsis}
                    onChange={(e) => setForm({ ...form, sinopsis: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 p-3 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2">
                  <input
                    id="is_featured"
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                    className="h-4 w-4 accent-[#0D47A1]"
                  />
                  <label htmlFor="is_featured" className="text-xs font-medium text-[#0B2545]">
                    Tampilkan sebagai Buku Pilihan di halaman beranda
                  </label>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3 text-xs text-[#B4443A]">
                  <Wrench className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-[#BBDEFB] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-[#BBDEFB] px-4 text-sm font-medium text-[#425B76]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0D47A1] px-5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1565C0] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Simpan Buku</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
