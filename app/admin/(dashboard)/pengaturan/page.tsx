import { getAdminSettings } from '@/lib/server/settings';
import { AdminSettingsClient } from '@/components/dashboard/AdminSettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const { settings, admins } = await getAdminSettings();

  if (!settings) {
    return (
      <div className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6 text-sm text-[#425B76]">
        Pengaturan belum tersedia di database Supabase. Pastikan migrasi SQL sudah dijalankan.
      </div>
    );
  }

  return <AdminSettingsClient initialSettings={settings} admins={admins} />;
}
