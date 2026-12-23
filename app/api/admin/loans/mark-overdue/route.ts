import { NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { markOverdueLoans } from '@/lib/server/loans';

export async function POST() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const { data, error } = await markOverdueLoans(admin.profile.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ updatedCount: Number(data ?? 0) });
}
