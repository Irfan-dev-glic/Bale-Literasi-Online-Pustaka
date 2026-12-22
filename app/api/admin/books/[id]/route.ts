import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { bookPayloadSchema, generateSlug } from '@/lib/validation';

const inspectionSchema = z.object({
  action: z.literal('resolve_inspection'),
  outcome: z.enum(['layak', 'tidak_layak']),
  note: z.string().trim().max(300).optional(),
});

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
  if (input.stok_tersedia + input.stok_perbaikan > input.stok_total) {
    return NextResponse.json(
      { error: 'Stok tersedia + stok perbaikan tidak boleh melebihi stok total.' },
      { status: 400 }
    );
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

  const parsed = inspectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Parameter pemeriksaan tidak valid.' }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.rpc('resolve_book_inspection_tx', {
    p_book_id: id,
    p_admin_id: admin.profile.id,
    p_outcome: parsed.data.outcome,
    p_note: parsed.data.note ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ book: data });
}
