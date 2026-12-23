import { requireAdmin } from '@/lib/server/auth';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminHeader } from '@/components/layout/AdminHeader';

export const dynamic = 'force-dynamic';

export default async function DashboardAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-screen bg-[#E3F2FD] text-[#0B2545] lg:flex">
      <AdminSidebar adminProfile={admin.profile} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader adminProfile={admin.profile} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
