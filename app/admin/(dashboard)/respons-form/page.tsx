import { getAdminBooks } from '@/lib/server/books';
import { getFormSubmissions } from '@/lib/server/form-submissions';
import { FormSubmissionsClient } from '@/components/loans/FormSubmissionsClient';

export const dynamic = 'force-dynamic';

export default async function AdminFormSubmissionsPage() {
  const [submissions, books] = await Promise.all([
    getFormSubmissions(100),
    getAdminBooks(),
  ]);

  return (
    <FormSubmissionsClient
      initialSubmissions={submissions}
      books={books.map((b) => ({
        id: b.id,
        judul: b.judul,
        slug: b.slug,
        stok_tersedia: b.stok_tersedia,
        stok_total: b.stok_total,
      }))}
    />
  );
}
