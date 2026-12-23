export type BookStatus = 'tersedia' | 'dalam_perbaikan' | 'nonaktif';

export interface Book {
  id: string;
  judul: string;
  slug: string;
  penulis: string;
  penerbit: string | null;
  tahun_terbit: number | null;
  kategori: string;
  isbn: string | null;
  sinopsis: string | null;
  cover_url: string | null;
  lokasi_rak: string;
  stok_total: number;
  stok_tersedia: number;
  stok_perbaikan: number;
  status: BookStatus;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export type BookSummary = Pick<
  Book,
  'id' | 'judul' | 'slug' | 'penulis' | 'lokasi_rak' | 'stok_tersedia' | 'stok_total'
>;
