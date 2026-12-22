import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { AdminSettingsClient } from '@/components/admin/AdminSettingsClient';
import { AdminProfile, AdminSettings } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const supabase = createSupabaseServiceClient();

  const [{ data: settings }, { data: admins }] = await Promise.all([
    supabase.from('settings').select('*').eq('id', 1).single(),
    supabase.from('admin_profiles').select('*').order('created_at', { ascending: true }),
  ]);

  return (
    <AdminSettingsClient
      initialSettings={settings as AdminSettings}
      admins={(admins ?? []) as AdminProfile[]}
    />
  );
}
