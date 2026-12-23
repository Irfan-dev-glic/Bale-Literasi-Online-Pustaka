import { z } from 'zod';

export const loanActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('approve'),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal('reject'),
    reason: z.string().trim().min(3, 'Alasan penolakan minimal 3 karakter').max(500),
  }),
  z.object({
    action: z.literal('cancel'),
    reason: z.string().trim().min(3, 'Alasan pembatalan minimal 3 karakter').max(500),
  }),
  z.object({
    action: z.literal('handover'),
    handedOverAt: z.string().datetime().optional(),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal('return'),
    condition: z.enum(['baik', 'perlu_pemeriksaan', 'hilang']),
    returnedAt: z.string().datetime().optional(),
    note: z.string().trim().max(500).optional(),
  }),
]);

export type LoanActionInput = z.infer<typeof loanActionSchema>;

export const settingsUpdateSchema = z.object({
  nama_komunitas: z.string().trim().min(3).max(150),
  alamat_komunitas: z.string().trim().min(5).max(300),
  kontak_publik: z.string().trim().min(3).max(200),
  hari_kegiatan: z.array(z.string().trim().min(2).max(20)).min(1),
  jam_mulai: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam mulai HH:MM'),
  jam_selesai: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam selesai HH:MM'),
  konfirmasi_jam_selesai: z.boolean(),
  zona_waktu: z.string().trim().min(3).max(60).default('Asia/Makassar'),
  request_code_ttl_hours: z.number().int().min(1).max(168).default(24),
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
  prosedur_buku_hilang_note: z.string().trim().min(3).max(600).optional(),
  prosedur_buku_hilang_final: z.boolean().optional(),
});
