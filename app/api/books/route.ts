import { NextRequest, NextResponse } from 'next/server';
import { getPublicBooks } from '@/lib/server/books';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const statusParam = sp.get('status');
  const ketersediaan =
    statusParam === 'tersedia' || statusParam === 'habis' || statusParam === 'perbaikan'
      ? statusParam
      : 'semua';

  const result = await getPublicBooks({
    featuredOnly: sp.get('featured') === 'true',
    search: sp.get('q') ?? undefined,
    kategori: sp.get('kategori') ?? undefined,
    ketersediaan,
  });

  return NextResponse.json({
    books: result.data,
    isDemoFallback: result.isDemoFallback,
  });
}
