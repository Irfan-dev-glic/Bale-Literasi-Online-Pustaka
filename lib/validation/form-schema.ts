import { z } from 'zod';

/**
 * Skema validasi payload webhook Google Form.
 * Catatan:
 * - `response_id` wajib berasal dari ID respons unik Google Form (bukan timestamp saja).
 * - `tanggal_rencana_kembali` adalah rencana dari peminjam dan TIDAK ditolak
 *   meskipun lebih dari 7 hari sejak formulir dikirim.
 */
export const googleFormPayloadSchema = z.object({
  response_id: z.string().trim().min(3, 'ID respons unik wajib ada').max(180),
  kode_pengajuan: z.string().trim().min(3, 'Kode pengajuan wajib diisi').max(64),
  nama_peminjam: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(120),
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
  persetujuan_data: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => {
      if (typeof v === 'boolean') return v;
      if (typeof v === 'string') {
        const lower = v.trim().toLowerCase();
        if (!lower || lower.includes('tidak') || lower.includes('belum') || lower === 'false' || lower === '0') {
          return false;
        }
        return (
          ['ya', 'yes', 'true', 'setuju', '1'].includes(lower) ||
          lower.startsWith('ya,') ||
          lower.includes('setuju')
        );
      }
      return true;
    }),
  submitted_at: z.string().trim().optional(),
});

export type GoogleFormPayload = z.infer<typeof googleFormPayloadSchema>;
