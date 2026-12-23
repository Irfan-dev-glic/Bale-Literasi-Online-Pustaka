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

export type PublicBook = Omit<Book, 'stok_perbaikan'>;

export type RequestCodeStatus = 'aktif' | 'digunakan' | 'kedaluwarsa';

export interface RequestCodeRecord {
  id: string;
  kode: string;
  book_id: string;
  status_penggunaan: RequestCodeStatus;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

