import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
  isSupabaseConfigured,
} from '@/lib/supabase/server';
import { SAMPLE_PUBLIC_SETTINGS } from '@/lib/server/sample-data';
import type { AdminProfile, AdminSettings, PublicSettings } from '@/types/admin';
import type { PublicDataResult } from '@/lib/server/books';

export async function getPublicSettings(): Promise<PublicDataResult<PublicSettings>> {
  if (!isSupabaseConfigured()) {
    return { data: SAMPLE_PUBLIC_SETTINGS, isDemoFallback: true };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('get_public_settings');

    if (error || !data || (Array.isArray(data) && data.length === 0)) {
      return { data: SAMPLE_PUBLIC_SETTINGS, isDemoFallback: true };
    }

    const row = Array.isArray(data) ? data[0] : data;
    return { data: row as PublicSettings, isDemoFallback: false };
  } catch {
    return { data: SAMPLE_PUBLIC_SETTINGS, isDemoFallback: true };
  }
}

export async function getAdminSettings(): Promise<{
  settings: AdminSettings | null;
  admins: AdminProfile[];
}> {
  const supabase = createSupabaseServiceClient();
  const [{ data: settings }, { data: admins }] = await Promise.all([
    supabase.from('settings').select('*').eq('id', 1).single(),
    supabase.from('admin_profiles').select('*').order('created_at', { ascending: true }),
  ]);

  return {
    settings: (settings as AdminSettings) ?? null,
    admins: (admins ?? []) as AdminProfile[],
  };
}
