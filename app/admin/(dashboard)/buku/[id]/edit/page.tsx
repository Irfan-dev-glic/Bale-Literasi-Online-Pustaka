import { notFound } from 'next/navigation';
import { getAdminBookById } from '@/lib/server/books';
import { AdminBookFormClient } from '@/components/books/AdminBookFormClient';

export const dynamic = 'force-dynamic';

export default async function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const book = await getAdminBookById(id);

  if (!book) {
    notFound();
  }

  return <AdminBookFormClient initialBook={book} />;
}
