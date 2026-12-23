import {
  createSupabaseServiceClient,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from '@/lib/supabase/server';
import { SAMPLE_BOOKS } from '@/lib/server/sample-data';
import { generateBorrowCode } from '@/lib/utils/format';
import type { Book } from '@/types/book';

export async function createBorrowRequestCode(params: {
  bookId: string;
  bookSlug: string;
}): Promise<{
  ok: boolean;
  status: number;
  kode?: string;
  bookSlug?: string;
  expiresAt?: string;
  isDemoFallback?: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    const sample = SAMPLE_BOOKS.find(
      (b) => b.id === params.bookId || b.slug === params.bookSlug
    );
    if (!sample) {
      return { ok: false, status: 404, error: 'Buku tidak ditemukan.' };
    }
    if (sample.status !== 'tersedia' || sample.stok_tersedia < 1) {
      return {
        ok: false,
        status: 400,
        error: 'Stok buku sedang tidak tersedia untuk pengajuan.',
      };
    }

    const kode = generateBorrowCode();
    return {
      ok: true,
      status: 200,
      kode,
      bookSlug: sample.slug,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      isDemoFallback: true,
    };
  }

  try {
    const supabase = createSupabaseServiceClient();
    const { data: book, error: bookErr } = await supabase
      .from('books')
      .select('id, slug, status, stok_tersedia')
      .eq('slug', params.bookSlug)
      .maybeSingle();

    if (bookErr || !book) {
      return { ok: false, status: 404, error: 'Buku tidak ditemukan.' };
    }

    if (book.status !== 'tersedia' || book.stok_tersedia < 1) {
      return {
        ok: false,
        status: 400,
        error: 'Stok buku sedang tidak tersedia atau dalam perbaikan.',
      };
    }

    const kode = generateBorrowCode();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { error: insertErr } = await supabase.from('borrow_codes').insert({
      kode,
      book_id: book.id,
      expires_at: expiresAt,
    });

    if (insertErr) {
      return {
        ok: false,
        status: 500,
        error: 'Gagal membuat kode pengajuan sementara.',
      };
    }

    return {
      ok: true,
      status: 200,
      kode,
      bookSlug: book.slug,
      expiresAt,
      isDemoFallback: false,
    };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'Terjadi kesalahan saat menyiapkan kode pengajuan.',
    };
  }
}

export async function getBorrowCodeDetails(kode: string): Promise<{
  kode: string;
  book: Book | null;
  expiresAt: string | null;
  isExpired: boolean;
  isDemoFallback: boolean;
}> {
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
