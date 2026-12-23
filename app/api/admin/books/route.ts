import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { bookPayloadSchema } from '@/lib/validation/book';
import { generateSlug } from '@/lib/utils/format';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ books: data });
}

export async function POST(req: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const parsed = bookPayloadSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: `${issue?.path?.join('.') || 'Data'}: ${issue?.message}` },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (input.stok_tersedia + input.stok_perbaikan > input.stok_total) {
    return NextResponse.json(
      { error: 'Jumlah stok tersedia + stok perbaikan tidak boleh melebihi stok total.' },
      { status: 400 }
    );
  }

  const slug = input.slug?.trim() ? generateSlug(input.slug) : generateSlug(input.judul);
  if (!slug) {
    return NextResponse.json({ error: 'Slug buku tidak valid.' }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  const { data: created, error } = await supabase
    .from('books')
    .insert({
      judul: input.judul,
      slug,
      penulis: input.penulis,
      penerbit: input.penerbit || null,
      tahun_terbit: input.tahun_terbit ?? null,
      kategori: input.kategori,
      isbn: input.isbn || null,
      sinopsis: input.sinopsis || null,
      cover_url: input.cover_url || null,
      lokasi_rak: input.lokasi_rak,
      stok_total: input.stok_total,
      stok_tersedia: input.stok_tersedia,
      stok_perbaikan: input.stok_perbaikan,
      status: input.status,
      is_featured: input.is_featured,
    })
    .select('*')
    .single();

  if (error) {
    const message = error.code === '23505' ? 'Slug buku sudah digunakan oleh buku lain.' : error.message;
    return NextResponse.json({ error: message }, { status: 400 });
  }

  await supabase.from('activity_logs').insert({
    admin_id: admin.profile.id,
    aksi: 'create_book',
    entitas: 'books',
    entitas_id: created.id,
    detail: { judul: created.judul, stok_total: created.stok_total },
  });

  return NextResponse.json({ book: created }, { status: 201 });
}
