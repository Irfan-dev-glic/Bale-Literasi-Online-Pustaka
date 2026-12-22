import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/auth';
import { processFormSubmission } from '@/lib/submissions/process-submission';

export async function POST(req: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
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

  const payload = { ...(body as Record<string, unknown>) };
  const retrySubmissionId =
    typeof payload.retrySubmissionId === 'string' ? payload.retrySubmissionId : undefined;
  delete payload.retrySubmissionId;

  // Untuk input manual dari Sheet tanpa response_id dari Google Form, buat ID deterministik jika belum diisi
  if (!payload.response_id || String(payload.response_id).trim() === '') {
    payload.response_id = `manual-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  }

  const result = await processFormSubmission({
    payload,
    source: 'manual_import',
    adminId: admin.profile.id,
    retrySubmissionId,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.message,
        submissionId: result.submissionId,
      },
      { status: 422 }
    );
  }

  return NextResponse.json(result, { status: 200 });
}
