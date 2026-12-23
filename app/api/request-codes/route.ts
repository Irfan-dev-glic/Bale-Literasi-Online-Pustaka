import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { requestCodeCreateSchema } from '@/lib/validation/book-schema';
import {
  createRequestCode,
  inspectRequestCode,
} from '@/lib/server/request-codes/request-code-service';

export async function GET(req: NextRequest) {
  const kode = req.nextUrl.searchParams.get('kode')?.trim();
  if (!kode || kode.length < 3 || kode.length > 64) {
    return NextResponse.json(
      { error: 'Parameter kode pengajuan tidak valid.' },
      { status: 400 }
    );
  }

  try {
    const result = await inspectRequestCode(kode);
    return NextResponse.json(result, { status: result.valid ? 200 : 200 });
  } catch {
    return NextResponse.json(
      { error: 'Gagal memeriksa kode pengajuan.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const forwardedFor = req.headers.get('x-forwarded-for') ?? 'unknown';
  const clientIp = forwardedFor.split(',')[0]?.trim() || 'unknown';

  const limit = checkRateLimit(`request-codes:${clientIp}`, 15, 60_000);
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
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = requestCodeCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data buku tidak lengkap.' },
      { status: 400 }
    );
  }

  try {
    const created = await createRequestCode(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'BOOK_NOT_FOUND') {
      return NextResponse.json({ error: 'Buku tidak ditemukan.' }, { status: 404 });
    }
    if (msg === 'OUT_OF_STOCK') {
      return NextResponse.json(
        { error: 'Stok buku sedang tidak tersedia untuk pengajuan baru.' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Gagal membuat kode pengajuan sementara.' },
      { status: 500 }
    );
  }
}
