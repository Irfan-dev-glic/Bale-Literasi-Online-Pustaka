import crypto from 'node:crypto';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { createSupabaseServiceClient, isServiceRoleConfigured } from '@/lib/supabase/admin';
import { mapDbBookToBook } from '@/lib/supabase/schema-adapter';
import { SAMPLE_BOOKS } from '@/lib/sample-data';
import type { PublicBook, RequestCodeRecord } from '@/types/book';

export function generateRequestCode(): string {
  const now = new Date();
  const yymm = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `BL-${yymm}-${suffix}`;
}

export function getDefaultRequestCodeTtlMinutes(): number {
  const envVal = Number(process.env.REQUEST_CODE_TTL_MINUTES ?? '');
  if (Number.isFinite(envVal) && envVal >= 5 && envVal <= 10080) {
    return Math.floor(envVal);
  }
  const envHours = Number(process.env.REQUEST_CODE_TTL_HOURS ?? '');
  if (Number.isFinite(envHours) && envHours >= 1 && envHours <= 168) {
    return Math.floor(envHours * 60);
  }
  return 60;
}

export interface CreateRequestCodeResult {
  kode: string;
  bookSlug: string;
  expiresAt: string;
  ttlMinutes: number;
  isDemoFallback: boolean;
  note: string;
}

/**
 * Membuat kode pengajuan sementara yang terikat pada satu buku.
 * PENTING: Kode bukan bukti persetujuan maupun reservasi stok.
 */
export async function createRequestCode(params: {
  bookSlug: string;
  bookId?: string;
}): Promise<CreateRequestCodeResult> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    const sample = SAMPLE_BOOKS.find(
      (b) => b.slug === params.bookSlug || (params.bookId && b.id === params.bookId)
    );
    if (!sample) {
      throw new Error('BOOK_NOT_FOUND');
    }
    if (sample.status !== 'tersedia' || sample.stok_tersedia < 1) {
      throw new Error('OUT_OF_STOCK');
    }

    const ttlMinutes = getDefaultRequestCodeTtlMinutes();
    const kode = generateRequestCode();
    return {
      kode,
      bookSlug: sample.slug,
      expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString(),
      ttlMinutes,
      isDemoFallback: true,
      note: 'Kode pengajuan bukan bukti persetujuan maupun reservasi stok.',
    };
  }

  const supabase = createSupabaseServiceClient();
  const { data: book, error: bookErr } = await supabase
    .from('books')
    .select('id, slug, status, available_stock')
    .eq('slug', params.bookSlug)
    .maybeSingle();

  if (bookErr || !book) {
    throw new Error('BOOK_NOT_FOUND');
  }
  if (book.status !== 'aktif' || book.available_stock < 1) {
    throw new Error('OUT_OF_STOCK');
  }

  const { data: settingRow } = await supabase
    .from('settings')
    .select('request_code_ttl_minutes')
    .eq('id', 1)
    .maybeSingle();

  const ttlMinutes =
    typeof settingRow?.request_code_ttl_minutes === 'number' &&
    settingRow.request_code_ttl_minutes > 0
      ? settingRow.request_code_ttl_minutes
      : getDefaultRequestCodeTtlMinutes();

  const kode = generateRequestCode();
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

  const { error: insertErr } = await supabase.from('request_codes').insert({
    code: kode,
    book_id: book.id,
    status: 'aktif',
    expires_at: expiresAt,
  });

  if (insertErr) {
    throw new Error(insertErr.message || 'Gagal menyimpan kode pengajuan.');
  }

  return {
    kode,
    bookSlug: book.slug,
    expiresAt,
    ttlMinutes,
    isDemoFallback: false,
    note: 'Kode pengajuan bukan bukti persetujuan maupun reservasi stok.',
  };
}

export interface InspectRequestCodeResult {
  valid: boolean;
  reason?: 'NOT_FOUND' | 'EXPIRED' | 'ALREADY_USED' | 'OUT_OF_STOCK';
  record?: Pick<RequestCodeRecord, 'kode' | 'status_penggunaan' | 'expires_at' | 'used_at'>;
  book?: Pick<PublicBook, 'id' | 'slug' | 'judul' | 'penulis' | 'stok_tersedia' | 'status'>;
  isDemoFallback: boolean;
}

export async function inspectRequestCode(kode: string): Promise<InspectRequestCodeResult> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return {
      valid: false,
      reason: 'NOT_FOUND',
      isDemoFallback: true,
    };
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from('request_codes')
    .select('code, status, expires_at, used_at, book:books(*)')
    .eq('code', kode.trim().toUpperCase())
    .maybeSingle();

  if (error || !data) {
    return { valid: false, reason: 'NOT_FOUND', isDemoFallback: false };
  }

  const rawBook = Array.isArray(data.book) ? data.book[0] : data.book;
  const bookRow = rawBook ? mapDbBookToBook(rawBook as Record<string, unknown>) : undefined;

  const isExpired =
    data.status === 'kedaluwarsa' || new Date(data.expires_at).getTime() < Date.now();

  if (data.status === 'terpakai') {
    return {
      valid: false,
      reason: 'ALREADY_USED',
      record: {
        kode: data.code,
        status_penggunaan: 'digunakan',
        expires_at: data.expires_at,
        used_at: data.used_at,
      },
      book: bookRow,
      isDemoFallback: false,
    };
  }

  if (isExpired) {
    return {
      valid: false,
      reason: 'EXPIRED',
      record: {
        kode: data.code,
        status_penggunaan: 'kedaluwarsa',
        expires_at: data.expires_at,
        used_at: data.used_at,
      },
      book: bookRow,
      isDemoFallback: false,
    };
  }

  if (bookRow && (bookRow.status !== 'tersedia' || bookRow.stok_tersedia < 1)) {
    return {
      valid: false,
      reason: 'OUT_OF_STOCK',
      record: {
        kode: data.code,
        status_penggunaan: 'aktif',
        expires_at: data.expires_at,
        used_at: data.used_at,
      },
      book: bookRow,
      isDemoFallback: false,
    };
  }

  return {
    valid: true,
    record: {
      kode: data.code,
      status_penggunaan: 'aktif',
      expires_at: data.expires_at,
      used_at: data.used_at,
    },
    book: bookRow,
    isDemoFallback: false,
  };
}
