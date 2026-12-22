import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { createSupabaseServiceClient, isServiceRoleConfigured } from '@/lib/supabase/admin';
import { SAMPLE_BOOKS, SAMPLE_PUBLIC_SETTINGS } from '@/lib/sample-data';
import { Book, PublicSettings } from '@/types/database';

export interface PublicDataResult<T> {
  data: T;
  isDemoFallback: boolean;
}

export async function getPublicSettings(): Promise<PublicDataResult<PublicSettings>> {
  if (!isSupabaseConfigured()) {
    return { data: SAMPLE_PUBLIC_SETTINGS, isDemoFallback: true };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('get_public_settings');

    if (error || !data || (Array.isArray(data) && data.length === 0)) {
      return { data: SAMPLE_PUBLIC_SETTINGS, isDemoFallback: true };
    }

    const row = Array.isArray(data) ? data[0] : data;
    return { data: row as PublicSettings, isDemoFallback: false };
  } catch {
    return { data: SAMPLE_PUBLIC_SETTINGS, isDemoFallback: true };
  }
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
      .neq('status', 'nonaktif')
      .order('is_featured', { ascending: false })
      .order('judul', { ascending: true });

    if (error || !data) {
      return { data: filterBooks(SAMPLE_BOOKS), isDemoFallback: true };
    }

    return { data: filterBooks(data as Book[]), isDemoFallback: false };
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
      .neq('status', 'nonaktif')
      .maybeSingle();

    if (error) {
      return { data: null, isDemoFallback: false };
    }

    return { data: (data as Book) ?? null, isDemoFallback: false };
  } catch {
    return { data: null, isDemoFallback: false };
  }
}

export async function getBorrowCodeDetails(kode: string): Promise<{
  kode: string;
  book: Book | null;
  expiresAt: string | null;
  isExpired: boolean;
  isDemoFallback: boolean;
}> {
  // Jika Supabase belum dikonfigurasi, dukung kode format preview ?slug=... atau kode contoh
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return {
      kode,
      book: null,
      expiresAt: null,
      isExpired: false,
      isDemoFallback: true,
    };
  }

  try {
    const adminClient = createSupabaseServiceClient();
    const { data: codeRow, error } = await adminClient
      .from('borrow_codes')
      .select('kode, expires_at, book:books(*)')
      .eq('kode', kode)
      .maybeSingle();

    if (error || !codeRow) {
      return {
        kode,
        book: null,
        expiresAt: null,
        isExpired: false,
        isDemoFallback: false,
      };
    }

    const book = (Array.isArray(codeRow.book) ? codeRow.book[0] : codeRow.book) as Book | null;
    const isExpired = new Date(codeRow.expires_at).getTime() < Date.now();

    return {
      kode: codeRow.kode,
      book,
      expiresAt: codeRow.expires_at,
      isExpired,
      isDemoFallback: false,
    };
  } catch {
    return {
      kode,
      book: null,
      expiresAt: null,
      isExpired: false,
      isDemoFallback: false,
    };
  }
}
