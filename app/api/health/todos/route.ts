import { NextResponse } from 'next/server';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Variabel lingkungan Supabase belum dikonfigurasi.' },
      { status: 503 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('todos')
      .select('id, title, created_at')
      .limit(5);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      rows: data ?? [],
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Gagal membaca tabel todos dari Supabase.' },
      { status: 500 }
    );
  }
}
