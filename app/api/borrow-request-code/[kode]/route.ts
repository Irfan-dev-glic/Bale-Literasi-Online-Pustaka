import { NextRequest, NextResponse } from 'next/server';
import { getBorrowCodeDetails } from '@/lib/server/request-codes';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ kode: string }> }
) {
  const { kode } = await context.params;
  const details = await getBorrowCodeDetails(kode);

  if (!details.book && !details.isDemoFallback) {
    return NextResponse.json({ error: 'Kode pengajuan tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json(details);
}
