import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import {
  mapDbSettingsToAdmin,
  mapDbSettingsToPublic,
  mapDayNamesToNumbers,
} from '@/lib/supabase/schema-adapter';
import { SAMPLE_PUBLIC_SETTINGS } from '@/lib/sample-data';
import type { AdminSettings, PublicSettings } from '@/types/database';

export async function getPublicSettings(): Promise<{
  data: PublicSettings;
  isDemoFallback: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { data: SAMPLE_PUBLIC_SETTINGS, isDemoFallback: true };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('get_public_settings');
  if (error || !data || (Array.isArray(data) && data.length === 0)) {
    return { data: SAMPLE_PUBLIC_SETTINGS, isDemoFallback: true };
  }

  const row = Array.isArray(data) ? data[0] : data;
  return {
    data: mapDbSettingsToPublic(row as Record<string, unknown>),
    isDemoFallback: false,
  };
}

export async function getAdminSettings(): Promise<AdminSettings> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .eq('id', 1)
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Pengaturan belum tersedia di database.');
  }

  return mapDbSettingsToAdmin(data as Record<string, unknown>);
}

export async function updateAdminSettings(
  adminId: string,
  payload: {
    nama_komunitas?: string;
    hari_kegiatan?: string[];
    jam_mulai?: string;
    jam_selesai?: string;
    zona_waktu?: string;
    request_code_ttl_hours?: number;
    google_form_url?: string;
  }
): Promise<AdminSettings> {
  const supabase = createSupabaseServiceClient();

  const dbUpdate: Record<string, unknown> = {};
  if (payload.hari_kegiatan) dbUpdate.activity_days = mapDayNamesToNumbers(payload.hari_kegiatan);
  if (payload.jam_mulai) dbUpdate.activity_start_time = payload.jam_mulai;
  if (payload.jam_selesai) dbUpdate.activity_end_time = payload.jam_selesai;
  if (payload.zona_waktu) dbUpdate.timezone = payload.zona_waktu;
  if (payload.google_form_url !== undefined) {
    dbUpdate.google_form_url = payload.google_form_url || null;
  }
  if (typeof payload.request_code_ttl_hours === 'number') {
    dbUpdate.request_code_ttl_minutes = payload.request_code_ttl_hours * 60;
  }
  if (payload.nama_komunitas) {
    dbUpdate.community_name = payload.nama_komunitas;
  }

  const { data, error } = await supabase
    .from('settings')
    .update(dbUpdate)
    .eq('id', 1)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Gagal memperbarui pengaturan.');
  }

  await supabase.from('activity_logs').insert({
    actor_admin_id: adminId,
    action: 'update_settings',
    entity_type: 'settings',
    details: dbUpdate,
  });

  return mapDbSettingsToAdmin(data as Record<string, unknown>);
}
