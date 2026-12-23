import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { returnLoan } from '@/lib/server/loans';
import { returnLoanSchema } from '@/lib/validation/loan';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const parsed = returnLoanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Parameter pengembalian tidak valid.' },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  if (
    (payload.condition === 'perlu_pemeriksaan' || payload.condition === 'hilang') &&
    (!payload.note || payload.note.trim().length < 3)
  ) {
    return NextResponse.json(
      { error: 'Catatan tindak lanjut wajib diisi minimal 3 karakter untuk kondisi ini.' },
      { status: 400 }
    );
  }

  const { data, error } = await returnLoan(
    id,
    admin.profile.id,
    payload.condition,
    payload.returnedAt,
    payload.note
  );
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ loan: data });
}
