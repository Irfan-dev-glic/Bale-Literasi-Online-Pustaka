import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { rejectLoan } from '@/lib/server/loans';
import { rejectLoanSchema } from '@/lib/validation/loan';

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

  const parsed = rejectLoanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Alasan penolakan tidak valid.' },
      { status: 400 }
    );
  }

  const { data, error } = await rejectLoan(id, admin.profile.id, parsed.data.reason);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ loan: data });
}
