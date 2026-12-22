import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { AdminBooksClient } from '@/components/admin/AdminBooksClient';
import { Book } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminBooksPage() {
  const supabase = createSupabaseServiceClient();
  const { data } = await supabase
    .from('books')
    .select('*')
    .order('updated_at', { ascending: false });

  return <AdminBooksClient initialBooks={(data ?? []) as Book[]} />;
}
