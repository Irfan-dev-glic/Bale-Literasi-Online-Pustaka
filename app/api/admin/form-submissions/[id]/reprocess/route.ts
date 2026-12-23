import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { reprocessFormSubmissionById } from '@/lib/server/form-submissions/form-service';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.length < 10) {
    return NextResponse.json({ error: 'ID respons tidak valid.' }, { status: 400 });
  }

  try {
    const result = await reprocessFormSubmissionById(id);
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

    return NextResponse.json({
      status: result.status,
      duplicate: Boolean(result.duplicate),
      submissionId: result.submissionId,
      loanId: result.loanId,
      message: result.message,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'SUBMISSION_NOT_FOUND') {
      return NextResponse.json({ error: 'Respons tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'Gagal memproses ulang respons formulir.' },
      { status: 500 }
    );
  }
}
