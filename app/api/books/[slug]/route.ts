import { NextRequest, NextResponse } from 'next/server';
import { getPublicBookBySlug } from '@/lib/server/books';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const result = await getPublicBookBySlug(slug);

  if (!result.data) {
    return NextResponse.json({ error: 'Buku tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json({
    book: result.data,
    isDemoFallback: result.isDemoFallback,
  });
}
