'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Upload, Wrench } from 'lucide-react';
import type { Book, BookStatus } from '@/types/book';
import { startRouteProgress } from '@/components/layout/RouteProgressBar';

interface AdminBookFormClientProps {
  initialBook?: Book | null;
}

export function AdminBookFormClient({ initialBook }: AdminBookFormClientProps) {
  const router = useRouter();
  const isEdit = Boolean(initialBook?.id);

  const [form, setForm] = useState({
    judul: initialBook?.judul ?? '',
    slug: initialBook?.slug ?? '',
    penulis: initialBook?.penulis ?? '',
    penerbit: initialBook?.penerbit ?? '',
    tahun_terbit: initialBook?.tahun_terbit ? String(initialBook.tahun_terbit) : '',
    kategori: initialBook?.kategori ?? 'Sastra & Fiksi',
    isbn: initialBook?.isbn ?? '',
    sinopsis: initialBook?.sinopsis ?? '',
    cover_url: initialBook?.cover_url ?? '',
    lokasi_rak: initialBook?.lokasi_rak ?? 'Rak Utama',
    stok_total: initialBook?.stok_total ?? 1,
    stok_tersedia: initialBook?.stok_tersedia ?? 1,
    stok_perbaikan: initialBook?.stok_perbaikan ?? 0,
    status: (initialBook?.status ?? 'tersedia') as BookStatus,
    is_featured: initialBook?.is_featured ?? false,
  });

  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);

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
      const res = await fetch(
        isEdit ? `/api/admin/books/${initialBook!.id}` : '/api/admin/books',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Gagal menyimpan data buku.');
        setSaving(false);
        return;
      }

      startRouteProgress();
      router.push('/admin/buku');
      router.refresh();
    } catch {
      setErrorMsg('Gagal menghubungi server.');
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#BBDEFB] pb-5">
        <Link
          href="/admin/buku"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D47A1] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kembali ke Daftar Buku</span>
        </Link>
        <h1 className="mt-2 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
          {isEdit ? 'Edit Data Buku' : 'Tambah Buku Baru'}
        </h1>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6 space-y-4"
      >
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
            <label className="block text-xs font-medium text-[#0B2545]">Stok Tersedia *</label>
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
            <label className="block text-xs font-medium text-[#0B2545]">Stok Perbaikan</label>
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
          <Link
            href="/admin/buku"
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#BBDEFB] px-4 text-sm font-medium text-[#425B76]"
          >
            Batal
          </Link>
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
  );
}
