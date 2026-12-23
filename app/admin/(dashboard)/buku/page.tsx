import { getAdminBooks } from '@/lib/server/books';
import { AdminBooksClient } from '@/components/books/AdminBooksClient';

export const dynamic = 'force-dynamic';

export default async function AdminBooksPage() {
  const books = await getAdminBooks();

  return <AdminBooksClient initialBooks={books} />;
}
