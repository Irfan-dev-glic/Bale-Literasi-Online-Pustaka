import { notFound } from 'next/navigation';
import { getAdminLoanById } from '@/lib/server/loans';
import { getAdminSettings } from '@/lib/server/settings';
import { LoanDetailClient } from '@/components/loans/LoanDetailClient';

export const dynamic = 'force-dynamic';

export default async function AdminLoanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ loan, events }, { settings }] = await Promise.all([
    getAdminLoanById(id),
    getAdminSettings(),
  ]);

  if (!loan) {
    notFound();
  }

  return (
    <LoanDetailClient
      loan={loan}
      events={events}
      jamSelesai={settings?.jam_selesai ?? '18:00'}
    />
  );
}
