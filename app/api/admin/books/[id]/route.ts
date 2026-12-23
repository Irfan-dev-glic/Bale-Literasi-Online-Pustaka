import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { getAdminBookById } from '@/lib/server/books';
import { resolveBookInspection, validateStockConsistency } from '@/lib/server/inventory';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { bookInspectionSchema, bookPayloadSchema } from '@/lib/validation/book';
import { generateSlug } from '@/lib/utils/format';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const { id } = await context.params;
  const book = await getAdminBookById(id);
  if (!book) {
    return NextResponse.json({ error: 'Buku tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json({ book });
}

export async function PATCH(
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

  const parsed = bookPayloadSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: `${issue?.path?.join('.') || 'Data'}: ${issue?.message}` },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const stockError = validateStockConsistency({
    stok_total: input.stok_total,
    stok_tersedia: input.stok_tersedia,
    stok_perbaikan: input.stok_perbaikan,
  });
  if (stockError) {
    return NextResponse.json({ error: stockError }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const updateFields: Record<string, unknown> = {
    judul: input.judul,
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
  };

  if (input.slug?.trim()) {
    updateFields.slug = generateSlug(input.slug);
  }

  const { data: updated, error } = await supabase
    .from('books')
    .update(updateFields)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from('activity_logs').insert({
    admin_id: admin.profile.id,
    aksi: 'update_book',
    entitas: 'books',
    entitas_id: id,
    detail: { judul: updated.judul, stok_tersedia: updated.stok_tersedia, status: updated.status },
  });

  return NextResponse.json({ book: updated });
}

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

  const parsed = bookInspectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Parameter pemeriksaan tidak valid.' }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await resolveBookInspection({
    supabase,
    bookId: id,
    adminId: admin.profile.id,
    outcome: parsed.data.outcome,
    note: parsed.data.note,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ book: data });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = createSupabaseServiceClient();

  const { data: archived, error } = await supabase
    .from('books')
    .update({ status: 'nonaktif' })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from('activity_logs').insert({
    admin_id: admin.profile.id,
    aksi: 'archive_book',
    entitas: 'books',
    entitas_id: id,
    detail: { judul: archived.judul },
  });

  return NextResponse.json({ book: archived });
}
