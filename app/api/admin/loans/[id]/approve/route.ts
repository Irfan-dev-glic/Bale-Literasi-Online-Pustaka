import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { approveLoan } from '@/lib/server/loans';
import { approveLoanSchema } from '@/lib/validation/loan';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown = {};
  try {
    const raw = await req.text();
    if (raw.trim()) body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const parsed = approveLoanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Parameter persetujuan tidak valid.' },
      { status: 400 }
    );
  }

  const { data, error } = await approveLoan(id, admin.profile.id, parsed.data.note);
  if (error) {
    const isConflict =
      error.code === '23505' ||
      error.message.includes('memiliki reservasi') ||
      error.message.includes('habis');
    return NextResponse.json({ error: error.message }, { status: isConflict ? 409 : 400 });
  }

  return NextResponse.json({ loan: data });
}
