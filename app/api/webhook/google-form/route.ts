import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { isServiceRoleConfigured } from '@/lib/supabase/admin';
import { processGoogleFormSubmission } from '@/lib/server/form-submissions/form-service';

function safeCompareSecret(provided: string, expected: string): boolean {
  const providedHash = crypto.createHash('sha256').update(provided).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(providedHash, expectedHash);
}

export async function POST(req: NextRequest) {
  const forwardedFor = req.headers.get('x-forwarded-for') ?? 'unknown';
  const clientIp = forwardedFor.split(',')[0]?.trim() || 'unknown';

  const limit = checkRateLimit(`webhook-google-form:${clientIp}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Batas laju tercapai. Coba lagi dalam ${limit.retryAfterSeconds} detik.` },
      { status: 429 }
    );
  }

  const configuredSecret = process.env.WEBHOOK_SECRET;
  if (!configuredSecret || configuredSecret.includes('replace-with')) {
    return NextResponse.json(
      { error: 'WEBHOOK_SECRET belum dikonfigurasi di server.' },
      { status: 503 }
    );
  }

  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: 'Konfigurasi Supabase service role belum tersedia.' },
      { status: 503 }
    );
  }

  const headerSecret =
    req.headers.get('x-webhook-secret') ??
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ??
    '';

  if (!headerSecret || !safeCompareSecret(headerSecret, configuredSecret)) {
    return NextResponse.json({ error: 'Secret webhook tidak valid.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Payload harus berupa objek JSON.' }, { status: 400 });
  }

  const result = await processGoogleFormSubmission({
    payload: body as Record<string, unknown>,
    source: 'webhook',
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        status: result.status,
        submissionId: result.submissionId,
        error: result.message,
      },
      { status: 422 }
    );
  }

  return NextResponse.json(
    {
      status: result.status,
      duplicate: Boolean(result.duplicate),
      submissionId: result.submissionId,
      loanId: result.loanId,
      message: result.message,
    },
    { status: 200 }
  );
}
