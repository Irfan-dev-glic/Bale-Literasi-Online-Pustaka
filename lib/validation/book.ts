import { z } from 'zod';

export const bookPayloadSchema = z.object({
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
      'URL cover harus diawali https:// atau path lokal /'
    ),
  lokasi_rak: z.string().trim().min(1, 'Lokasi rak wajib diisi').max(100),
  stok_total: z.number().int().min(0).max(500),
  stok_tersedia: z.number().int().min(0).max(500),
  stok_perbaikan: z.number().int().min(0).max(500).default(0),
  status: z.enum(['tersedia', 'dalam_perbaikan', 'nonaktif']),
  is_featured: z.boolean().default(false),
});

export const bookInspectionSchema = z.object({
  action: z.literal('resolve_inspection'),
  outcome: z.enum(['layak', 'tidak_layak']),
  note: z.string().trim().max(300).optional(),
});
