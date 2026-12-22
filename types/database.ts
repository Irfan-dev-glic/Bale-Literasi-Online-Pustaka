export type BookStatus = 'tersedia' | 'dalam_perbaikan' | 'nonaktif';

export type LoanStatus =
  | 'menunggu_verifikasi'
  | 'disetujui'
  | 'dibatalkan'
  | 'ditolak'
  | 'dipinjam'
  | 'terlambat'
  | 'dikembalikan';

export type ReturnCondition = 'baik' | 'perlu_pemeriksaan' | 'hilang';

export type SubmissionProcessingStatus =
  | 'pending'
  | 'processed'
  | 'failed'
  | 'duplicate_ignored';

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

export interface PublicSettings {
  nama_komunitas: string;
  alamat_komunitas: string;
  kontak_publik: string;
  hari_kegiatan: string[];
  jam_mulai: string;
  jam_selesai: string;
  konfirmasi_jam_selesai: boolean;
  google_form_url: string;
  prefill_kode_entry: string;
  prefill_buku_entry: string;
  privasi_ringkas: string;
  masa_simpan_data_note: string;
}

export interface AdminSettings extends PublicSettings {
  id: number;
  google_sheet_url: string;
  batas_batal_reservasi_note: string;
  batas_batal_reservasi_final: boolean;
  penanganan_libur_note: string;
  penanganan_libur_final: boolean;
  masa_simpan_data_final: boolean;
  kebijakan_pengajuan_ganda_note: string;
  kebijakan_pengajuan_ganda_final: boolean;
  updated_at: string;
  updated_by: string | null;
}

export interface AdminProfile {
  id: string;
  auth_user_id: string;
  nama: string;
  email: string;
  kontak_internal: string | null;
  peran: 'admin' | 'koordinator';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Loan {
  id: string;
  kode_pengajuan: string;
  nama_peminjam: string;
  no_hp_raw: string;
  no_hp_normal: string;
  alamat: string;
  book_id: string;
  tanggal_rencana_kembali: string | null;
  tanggal_serah_terima: string | null;
  tanggal_jatuh_tempo: string | null;
  tanggal_kembali_aktual: string | null;
  status: LoanStatus;
  kondisi_kembali: ReturnCondition | null;
  catatan_admin: string | null;
  id_respons_form: string | null;
  submission_id: string | null;
  approved_by: string | null;
  handed_over_by: string | null;
  returned_to: string | null;
  created_at: string;
  updated_at: string;
  book?: Pick<Book, 'id' | 'judul' | 'slug' | 'penulis' | 'lokasi_rak' | 'stok_tersedia' | 'stok_total'> | null;
}

export interface LoanEvent {
  id: string;
  loan_id: string;
  jenis_peristiwa: string;
  admin_id: string | null;
  keterangan: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  admin?: Pick<AdminProfile, 'nama'> | null;
}

export interface FormSubmission {
  id: string;
  id_respons_unik: string;
  kode_pengajuan: string | null;
  sumber: 'webhook' | 'manual_import';
  raw_payload: Record<string, unknown>;
  status_pemrosesan: SubmissionProcessingStatus;
  pesan_error: string | null;
  loan_id: string | null;
  created_at: string;
  processed_at: string | null;
}

export interface ActivityLog {
  id: string;
  admin_id: string | null;
  aksi: string;
  entitas: string;
  entitas_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface BorrowCodeRecord {
  id: string;
  kode: string;
  book_id: string;
  expires_at: string;
  created_at: string;
}
