import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(req: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Format upload tidak valid.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File sampul wajib dipilih.' }, { status: 400 });
  }

  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: 'Format gambar harus JPG, PNG, atau WebP.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: 'Ukuran gambar maksimal 2 MB.' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const filePath = `covers/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const supabase = createSupabaseServiceClient();
  const { error: uploadErr } = await supabase.storage
    .from('book-covers')
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: `Gagal mengunggah gambar ke Supabase Storage: ${uploadErr.message}` },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = supabase.storage
    .from('book-covers')
    .getPublicUrl(filePath);

  return NextResponse.json({ url: publicUrlData.publicUrl });
}
