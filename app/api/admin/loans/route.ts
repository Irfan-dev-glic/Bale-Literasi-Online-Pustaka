import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { getAdminLoans } from '@/lib/server/loans';

export async function GET(req: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const statusFilter = req.nextUrl.searchParams.get('status') ?? undefined;
  const loans = await getAdminLoans(statusFilter);
  return NextResponse.json({ loans });
}
