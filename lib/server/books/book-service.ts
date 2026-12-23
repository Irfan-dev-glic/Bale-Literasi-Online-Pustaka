import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { mapDbBookToBook } from '@/lib/supabase/schema-adapter';
import { SAMPLE_BOOKS } from '@/lib/sample-data';
import type { Book, PublicBook } from '@/types/book';
import { generateSlug } from '@/lib/validation/book-schema';

export interface ListPublicBooksFilter {
  search?: string;
  kategori?: string;
  ketersediaan?: 'semua' | 'tersedia' | 'habis' | 'perbaikan';
  featuredOnly?: boolean;
}

export interface ServiceResult<T> {
  data: T;
  isDemoFallback: boolean;
}

function toPublicBook(book: Book): PublicBook {
  return {
    id: book.id,
    judul: book.judul,
    slug: book.slug,
    penulis: book.penulis,
    penerbit: book.penerbit,
    tahun_terbit: book.tahun_terbit,
    kategori: book.kategori,
    isbn: book.isbn,
    sinopsis: book.sinopsis,
    cover_url: book.cover_url,
    lokasi_rak: book.lokasi_rak,
    stok_total: book.stok_total,
    stok_tersedia: book.stok_tersedia,
    status: book.status,
    is_featured: book.is_featured,
    created_at: book.created_at,
    updated_at: book.updated_at,
  };
}

function filterBooks(items: Book[], options?: ListPublicBooksFilter): PublicBook[] {
  let result = items.filter((b) => b.status !== 'nonaktif');

  if (options?.featuredOnly) {
    result = result.filter((b) => b.is_featured);
  }
  if (options?.kategori && options.kategori !== 'semua') {
    result = result.filter((b) => b.kategori === options.kategori);
  }
  if (options?.ketersediaan && options.ketersediaan !== 'semua') {
    if (options.ketersediaan === 'tersedia') {
      result = result.filter((b) => b.status === 'tersedia' && b.stok_tersedia > 0);
    } else if (options.ketersediaan === 'habis') {
      result = result.filter((b) => b.status === 'tersedia' && b.stok_tersedia === 0);
    } else if (options.ketersediaan === 'perbaikan') {
      result = result.filter((b) => b.status === 'dalam_perbaikan');
    }
  }
  if (options?.search?.trim()) {
    const q = options.search.trim().toLowerCase();
    result = result.filter(
      (b) =>
        b.judul.toLowerCase().includes(q) ||
        b.penulis.toLowerCase().includes(q) ||
        b.kategori.toLowerCase().includes(q) ||
        (b.isbn ?? '').toLowerCase().includes(q)
    );
  }

  return result.map(toPublicBook);
}

/**
 * Mengambil katalog buku aktif tanpa menyertakan data pribadi peminjam.
 */
export async function listPublicBooks(
  options?: ListPublicBooksFilter
): Promise<ServiceResult<PublicBook[]>> {
  if (!isSupabaseConfigured()) {
    return { data: filterBooks(SAMPLE_BOOKS, options), isDemoFallback: true };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('status', 'aktif')
    .order('title', { ascending: true });

  if (error || !data) {
    return { data: filterBooks(SAMPLE_BOOKS, options), isDemoFallback: true };
  }

  const mapped = (data as Record<string, unknown>[]).map(mapDbBookToBook);
  return { data: filterBooks(mapped, options), isDemoFallback: false };
}

export async function getPublicBookBySlug(
  slug: string
): Promise<ServiceResult<PublicBook | null>> {
  if (!isSupabaseConfigured()) {
    const found = SAMPLE_BOOKS.find((b) => b.slug === slug && b.status !== 'nonaktif');
    return { data: found ? toPublicBook(found) : null, isDemoFallback: true };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'aktif')
    .maybeSingle();

  if (error || !data) {
    return { data: null, isDemoFallback: false };
  }

  return { data: toPublicBook(mapDbBookToBook(data as Record<string, unknown>)), isDemoFallback: false };
}

/**
 * Mengarsipkan buku (`status = 'diarsipkan'`, `archived_at = now()`) tanpa menghapus riwayat peminjaman.
 */
export async function archiveBook(bookId: string, adminId: string): Promise<Book> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from('books')
    .update({ status: 'diarsipkan', archived_at: new Date().toISOString() })
    .eq('id', bookId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Gagal mengarsipkan buku.');
  }

  const mapped = mapDbBookToBook(data as Record<string, unknown>);
  await supabase.from('activity_logs').insert({
    actor_admin_id: adminId,
    action: 'archive_book',
    entity_type: 'books',
    entity_id: bookId,
    details: { slug: mapped.slug, title: mapped.judul },
  });

  return mapped;
}

export async function resolveUniqueBookSlug(desiredSlug: string, judul: string): Promise<string> {
  const base = generateSlug(desiredSlug || judul) || `buku-${Date.now()}`;
  const supabase = createSupabaseServiceClient();
  const { data } = await supabase.from('books').select('id').eq('slug', base).maybeSingle();
  if (!data) return base;
  return `${base}-${Date.now().toString(36).slice(-4)}`;
}
