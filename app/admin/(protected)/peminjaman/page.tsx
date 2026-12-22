import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { AdminLoansClient } from '@/components/admin/AdminLoansClient';
import { Book, FormSubmission, Loan, LoanEvent } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminLoansPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const supabase = createSupabaseServiceClient();

  const [
    { data: loansData },
    { data: eventsData },
    { data: submissionsData },
    { data: booksData },
    { data: settingsData },
  ] = await Promise.all([
    supabase
      .from('loans')
      .select('*, book:books(id, judul, slug, penulis, lokasi_rak, stok_tersedia, stok_total)')
      .order('created_at', { ascending: false }),
    supabase
      .from('loan_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(400),
    supabase
      .from('form_submissions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('books')
      .select('id, judul, slug, stok_tersedia, stok_total')
      .order('judul', { ascending: true }),
    supabase.from('settings').select('jam_selesai').eq('id', 1).single(),
  ]);

  return (
    <AdminLoansClient
      initialLoans={(loansData ?? []) as Loan[]}
      initialEvents={(eventsData ?? []) as LoanEvent[]}
      initialSubmissions={(submissionsData ?? []) as FormSubmission[]}
      books={
        (booksData ?? []) as Pick<
          Book,
          'id' | 'judul' | 'slug' | 'stok_tersedia' | 'stok_total'
        >[]
      }
      jamSelesai={settingsData?.jam_selesai ?? '18:00'}
      initialStatusFilter={params.status ?? 'semua'}
      initialTab={params.tab ?? 'loans'}
    />
  );
}
