import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
  isSupabaseConfigured,
} from '@/lib/supabase/server';
import { mapDbBookToBook } from '@/lib/supabase/schema-adapter';
import { SAMPLE_BOOKS } from '@/lib/server/sample-data';
import type { Book } from '@/types/book';

export interface PublicDataResult<T> {
  data: T;
  isDemoFallback: boolean;
}

export async function getPublicBooks(options?: {
  featuredOnly?: boolean;
  search?: string;
  kategori?: string;
  ketersediaan?: 'semua' | 'tersedia' | 'habis' | 'perbaikan';
}): Promise<PublicDataResult<Book[]>> {
  const filterBooks = (items: Book[]): Book[] => {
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

    if (options?.search && options.search.trim()) {
      const q = options.search.trim().toLowerCase();
      result = result.filter(
        (b) =>
          b.judul.toLowerCase().includes(q) ||
          b.penulis.toLowerCase().includes(q) ||
          b.kategori.toLowerCase().includes(q) ||
          (b.isbn ?? '').toLowerCase().includes(q)
      );
    }

    return result;
  };

  if (!isSupabaseConfigured()) {
    return { data: filterBooks(SAMPLE_BOOKS), isDemoFallback: true };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('books')
      .select('*')
      .eq('status', 'aktif')
      .order('title', { ascending: true });

    if (error || !data) {
      return { data: filterBooks(SAMPLE_BOOKS), isDemoFallback: true };
    }

    const mapped = (data as Record<string, unknown>[]).map(mapDbBookToBook);
    return { data: filterBooks(mapped), isDemoFallback: false };
  } catch {
    return { data: filterBooks(SAMPLE_BOOKS), isDemoFallback: true };
  }
}

export async function getPublicBookBySlug(
  slug: string
): Promise<PublicDataResult<Book | null>> {
  if (!isSupabaseConfigured()) {
    const found = SAMPLE_BOOKS.find((b) => b.slug === slug && b.status !== 'nonaktif') ?? null;
    return { data: found, isDemoFallback: true };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('books')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'aktif')
      .maybeSingle();

    if (error) {
      return { data: null, isDemoFallback: false };
    }

    return {
      data: data ? mapDbBookToBook(data as Record<string, unknown>) : null,
      isDemoFallback: false,
    };
  } catch {
    return { data: null, isDemoFallback: false };
  }
}

export async function getAdminBooks(): Promise<Book[]> {
  const supabase = createSupabaseServiceClient();
  const { data } = await supabase
    .from('books')
    .select('*')
    .order('updated_at', { ascending: false });

  return ((data ?? []) as Record<string, unknown>[]).map(mapDbBookToBook);
}

export async function getAdminBookById(id: string): Promise<Book | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return null;
  return mapDbBookToBook(data as Record<string, unknown>);
}
