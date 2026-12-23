import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { createBorrowCodeSchema } from '@/lib/validation/loan';
import { createBorrowRequestCode } from '@/lib/server/request-codes';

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

  const parsed = createBorrowCodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Data buku tidak lengkap.' }, { status: 400 });
  }

  const result = await createBorrowRequestCode(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    kode: result.kode,
    bookSlug: result.bookSlug,
    expiresAt: result.expiresAt,
    isDemoFallback: result.isDemoFallback,
  });
}
