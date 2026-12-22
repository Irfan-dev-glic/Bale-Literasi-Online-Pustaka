import { z } from 'zod';

/**
 * Normalisasi nomor HP Indonesia menjadi format konsisten `628...`
 * Contoh:
 *  - "0812-3456-7890" -> "6281234567890"
 *  - "+62 812 3456 7890" -> "6281234567890"
 *  - "81234567890" -> "6281234567890"
 */
export function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  let cleaned = digits.startsWith('+') ? digits.slice(1) : digits;

  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }

  if (!/^628\d{7,12}$/.test(cleaned)) {
    throw new Error(
      'Nomor HP tidak valid. Gunakan format nomor seluler Indonesia (misal 0812xxxxxxx atau +62812xxxxxxx).'
    );
  }

  return cleaned;
}

export function generateSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function generateBorrowCode(): string {
  const now = new Date();
  const yymm = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 4; i++) {
    rand += chars[bytes[i] % chars.length];
  }
  return `BL-${yymm}-${rand}`;
}

export const formWebhookSchema = z.object({
  response_id: z.string().trim().min(3, 'ID respons unik wajib ada').max(180),
  kode_pengajuan: z.string().trim().min(3, 'Kode pengajuan wajib diisi').max(64),
  nama_peminjam: z.string().trim().min(2, 'Nama peminjam minimal 2 karakter').max(120),
  no_hp: z.string().trim().min(8, 'Nomor HP wajib diisi').max(30),
  alamat: z.string().trim().min(5, 'Alamat wajib diisi').max(400),
  book_id: z.string().uuid().optional().or(z.literal('')),
  book_slug: z.string().trim().max(160).optional().or(z.literal('')),
  book_title: z.string().trim().max(200).optional().or(z.literal('')),
  tanggal_rencana_kembali: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal rencana kembali harus YYYY-MM-DD')
    .optional()
    .or(z.literal('')),
  submitted_at: z.string().trim().optional(),
});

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

export const settingsPayloadSchema = z.object({
  nama_komunitas: z.string().trim().min(3).max(150),
  alamat_komunitas: z.string().trim().min(5).max(300),
  kontak_publik: z.string().trim().min(3).max(200),
  hari_kegiatan: z.array(z.string().trim().min(2).max(20)).min(1),
  jam_mulai: z.string().regex(/^\d{2}:\d{2}$/, 'Format jam mulai HH:MM'),
  jam_selesai: z.string().regex(/^\d{2}:\d{2}$/, 'Format jam selesai HH:MM'),
  konfirmasi_jam_selesai: z.boolean(),
  google_form_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => !v || v.startsWith('https://'), 'URL Google Form harus https://'),
  google_sheet_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => !v || v.startsWith('https://'), 'URL Google Sheet harus https://'),
  prefill_kode_entry: z.string().trim().max(80),
  prefill_buku_entry: z.string().trim().max(80),
  privasi_ringkas: z.string().trim().min(10).max(600),
  batas_batal_reservasi_note: z.string().trim().min(3).max(600),
  batas_batal_reservasi_final: z.boolean(),
  penanganan_libur_note: z.string().trim().min(3).max(600),
  penanganan_libur_final: z.boolean(),
  masa_simpan_data_note: z.string().trim().min(3).max(600),
  masa_simpan_data_final: z.boolean(),
  kebijakan_pengajuan_ganda_note: z.string().trim().min(3).max(600),
  kebijakan_pengajuan_ganda_final: z.boolean(),
});
