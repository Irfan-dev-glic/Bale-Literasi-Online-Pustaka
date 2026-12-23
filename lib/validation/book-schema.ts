import { z } from 'zod';

export function generateSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export const bookCreateSchema = z
  .object({
    judul: z.string().trim().min(2, 'Judul buku wajib diisi').max(200),
    slug: z.string().trim().min(2).max(160).optional(),
    penulis: z.string().trim().min(2, 'Nama penulis wajib diisi').max(160),
    penerbit: z.string().trim().max(160).optional().nullable(),
    tahun_terbit: z
      .union([z.number().int().min(1800).max(2100), z.nan(), z.null()])
      .optional()
      .transform((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : null)),
    kategori: z.string().trim().min(2, 'Kategori wajib diisi').max(80),
    isbn: z.string().trim().max(40).optional().nullable(),
    sinopsis: z.string().trim().max(3000).optional().nullable(),
    cover_url: z
      .string()
      .trim()
      .max(600)
      .optional()
      .nullable()
      .refine(
        (val) => !val || val.startsWith('https://') || val.startsWith('/'),
        'URL sampul harus diawali https:// atau path lokal /'
      ),
    lokasi_rak: z.string().trim().min(1, 'Lokasi rak wajib diisi').max(100),
    stok_total: z.number().int().min(0).max(500),
    stok_tersedia: z.number().int().min(0).max(500),
    stok_perbaikan: z.number().int().min(0).max(500).default(0),
    status: z.enum(['tersedia', 'dalam_perbaikan', 'nonaktif']).default('tersedia'),
    is_featured: z.boolean().default(false),
  })
  .refine(
    (data) => data.stok_tersedia + data.stok_perbaikan <= data.stok_total,
    {
      message: 'Jumlah stok tersedia + stok perbaikan tidak boleh melebihi stok total.',
      path: ['stok_tersedia'],
    }
  );

export const bookUpdateSchema = z
  .object({
    judul: z.string().trim().min(2).max(200).optional(),
    slug: z.string().trim().min(2).max(160).optional(),
    penulis: z.string().trim().min(2).max(160).optional(),
    penerbit: z.string().trim().max(160).optional().nullable(),
    tahun_terbit: z.number().int().min(1800).max(2100).optional().nullable(),
    kategori: z.string().trim().min(2).max(80).optional(),
    isbn: z.string().trim().max(40).optional().nullable(),
    sinopsis: z.string().trim().max(3000).optional().nullable(),
    cover_url: z
      .string()
      .trim()
      .max(600)
      .optional()
      .nullable()
      .refine(
        (val) => !val || val.startsWith('https://') || val.startsWith('/'),
        'URL sampul harus diawali https:// atau path lokal /'
      ),
    lokasi_rak: z.string().trim().min(1).max(100).optional(),
    stok_total: z.number().int().min(0).max(500).optional(),
    stok_tersedia: z.number().int().min(0).max(500).optional(),
    stok_perbaikan: z.number().int().min(0).max(500).optional(),
    status: z.enum(['tersedia', 'dalam_perbaikan', 'nonaktif']).optional(),
    is_featured: z.boolean().optional(),
  });

export const bookQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  kategori: z.string().trim().max(80).optional(),
  ketersediaan: z.enum(['semua', 'tersedia', 'habis', 'perbaikan']).optional(),
  featured: z.enum(['true', 'false']).optional(),
});

export const requestCodeCreateSchema = z.object({
  bookId: z.string().trim().min(1).max(100).optional(),
  bookSlug: z.string().trim().min(1).max(180),
});
