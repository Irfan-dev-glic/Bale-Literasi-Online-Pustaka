import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';

export async function GET(req: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const statusFilter = req.nextUrl.searchParams.get('status');
  const supabase = createSupabaseServiceClient();

  let query = supabase
    .from('loans')
    .select(
      '*, book:books(id, judul, slug, penulis, lokasi_rak, stok_tersedia, stok_total)'
    )
    .order('created_at', { ascending: false });

  if (statusFilter && statusFilter !== 'semua') {
    query = query.eq('status', statusFilter);
  }

  const { data: loans, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ loans });
}
