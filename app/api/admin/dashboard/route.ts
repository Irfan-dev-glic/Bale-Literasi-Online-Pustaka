import { NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { getDashboardSummary } from '@/lib/server/dashboard';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const summary = await getDashboardSummary();
  return NextResponse.json(summary);
}
