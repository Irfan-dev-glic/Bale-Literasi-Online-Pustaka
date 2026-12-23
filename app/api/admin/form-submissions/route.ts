import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { getFormSubmissions, processFormSubmission } from '@/lib/server/form-submissions';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const submissions = await getFormSubmissions(100);
  return NextResponse.json({ submissions });
}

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
    typeof payload.retrySubmissionId === 'string' && payload.retrySubmissionId.trim()
      ? payload.retrySubmissionId.trim()
      : undefined;
  delete payload.retrySubmissionId;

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
