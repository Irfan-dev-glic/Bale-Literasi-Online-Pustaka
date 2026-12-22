import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/rate-limit';
import { generateBorrowCode } from '@/lib/validation';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { createSupabaseServiceClient, isServiceRoleConfigured } from '@/lib/supabase/admin';
import { SAMPLE_BOOKS } from '@/lib/sample-data';

const requestSchema = z.object({
  bookId: z.string().trim().min(1).max(100),
  bookSlug: z.string().trim().min(1).max(180),
});

export async function POST(req: NextRequest) {
  const forwardedFor = req.headers.get('x-forwarded-for') ?? 'unknown';
  const clientIp = forwardedFor.split(',')[0]?.trim() || 'unknown';

  const limit = checkRateLimit(`borrow-code:${clientIp}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak permintaan kode pengajuan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Data buku tidak lengkap.' }, { status: 400 });
  }

  const { bookId, bookSlug } = parsed.data;

  // Mode preview ketika env Supabase belum diisi
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    const sample = SAMPLE_BOOKS.find((b) => b.id === bookId || b.slug === bookSlug);
    if (!sample) {
      return NextResponse.json({ error: 'Buku tidak ditemukan.' }, { status: 404 });
    }
    if (sample.status !== 'tersedia' || sample.stok_tersedia < 1) {
      return NextResponse.json(
        { error: 'Stok buku sedang tidak tersedia untuk pengajuan.' },
        { status: 400 }
      );
    }

    const kode = generateBorrowCode();
    return NextResponse.json({
      kode,
      bookSlug: sample.slug,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      isDemoFallback: true,
    });
  }

  try {
    const supabase = createSupabaseServiceClient();
    const { data: book, error: bookErr } = await supabase
      .from('books')
      .select('id, slug, status, stok_tersedia')
      .eq('slug', bookSlug)
      .maybeSingle();

    if (bookErr || !book) {
      return NextResponse.json({ error: 'Buku tidak ditemukan.' }, { status: 404 });
    }

    if (book.status !== 'tersedia' || book.stok_tersedia < 1) {
      return NextResponse.json(
        { error: 'Stok buku sedang tidak tersedia atau dalam perbaikan.' },
        { status: 400 }
      );
    }

    const kode = generateBorrowCode();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { error: insertErr } = await supabase.from('borrow_codes').insert({
      kode,
      book_id: book.id,
      expires_at: expiresAt,
    });

    if (insertErr) {
      return NextResponse.json(
        { error: 'Gagal membuat kode pengajuan sementara.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      kode,
      bookSlug: book.slug,
      expiresAt,
      isDemoFallback: false,
    });
  } catch {
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat menyiapkan kode pengajuan.' },
      { status: 500 }
    );
  }
}
