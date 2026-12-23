import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { getAdminLoanById } from '@/lib/server/loans';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const { id } = await context.params;
  const { loan, events } = await getAdminLoanById(id);

  if (!loan) {
    return NextResponse.json({ error: 'Data peminjaman tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json({ loan, events });
}
