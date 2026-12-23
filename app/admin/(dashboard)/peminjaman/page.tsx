import { getAdminBooks } from '@/lib/server/books';
import { getAdminLoans } from '@/lib/server/loans';
import { getAdminSettings } from '@/lib/server/settings';
import { LoanTable } from '@/components/loans/LoanTable';

export const dynamic = 'force-dynamic';

export default async function AdminLoansPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const [loans, books, { settings }] = await Promise.all([
    getAdminLoans(),
    getAdminBooks(),
    getAdminSettings(),
  ]);

  return (
    <LoanTable
      initialLoans={loans}
      books={books.map((b) => ({
        id: b.id,
        judul: b.judul,
        slug: b.slug,
        stok_tersedia: b.stok_tersedia,
        stok_total: b.stok_total,
      }))}
      jamSelesai={settings?.jam_selesai ?? '18:00'}
      initialStatusFilter={params.status ?? 'semua'}
    />
  );
}
