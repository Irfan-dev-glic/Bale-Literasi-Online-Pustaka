import { z } from 'zod';

export const approveLoanSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

export const rejectLoanSchema = z.object({
  reason: z.string().trim().min(3, 'Alasan penolakan minimal 3 karakter').max(500),
});

export const cancelLoanSchema = z.object({
  reason: z.string().trim().min(3, 'Alasan pembatalan minimal 3 karakter').max(500),
});

export const deliverLoanSchema = z.object({
  handedOverAt: z.string().datetime().optional(),
  note: z.string().trim().max(500).optional(),
});

export const returnLoanSchema = z.object({
  condition: z.enum(['baik', 'perlu_pemeriksaan', 'hilang']),
  returnedAt: z.string().datetime().optional(),
  note: z.string().trim().max(500).optional(),
});

export const createBorrowCodeSchema = z.object({
  bookId: z.string().trim().min(1).max(100),
  bookSlug: z.string().trim().min(1).max(180),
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
