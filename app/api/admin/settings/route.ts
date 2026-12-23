import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/server/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { settingsPayloadSchema } from '@/lib/validation/loan';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const supabase = createSupabaseServiceClient();
  const [{ data: settings, error: setErr }, { data: admins, error: admErr }] = await Promise.all([
    supabase.from('settings').select('*').eq('id', 1).single(),
    supabase.from('admin_profiles').select('*').order('created_at', { ascending: true }),
  ]);

  if (setErr || admErr) {
    return NextResponse.json(
      { error: setErr?.message ?? admErr?.message ?? 'Gagal memuat pengaturan.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ settings, admins });
}

export async function PATCH(req: NextRequest) {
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

  const parsed = settingsPayloadSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: `${issue?.path?.join('.') || 'Pengaturan'}: ${issue?.message}` },
      { status: 400 }
    );
  }

  const supabase = createSupabaseServiceClient();
  const { data: updated, error } = await supabase
    .from('settings')
    .update({
      ...parsed.data,
      updated_by: admin.profile.id,
    })
    .eq('id', 1)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from('activity_logs').insert({
    admin_id: admin.profile.id,
    aksi: 'update_settings',
    entitas: 'settings',
    entitas_id: '1',
    detail: {
      jam_mulai: updated.jam_mulai,
      jam_selesai: updated.jam_selesai,
      konfirmasi_jam_selesai: updated.konfirmasi_jam_selesai,
    },
  });

  return NextResponse.json({ settings: updated });
}
