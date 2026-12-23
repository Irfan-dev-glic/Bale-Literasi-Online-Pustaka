import type { AdminProfile } from './admin';
import type { BookSummary } from './book';

export type LoanStatus =
  | 'menunggu_verifikasi'
  | 'disetujui'
  | 'dibatalkan'
  | 'ditolak'
  | 'dipinjam'
  | 'terlambat'
  | 'dikembalikan'
  | 'hilang';

export type ReturnCondition = 'baik' | 'perlu_pemeriksaan' | 'hilang';

export interface Loan {
  id: string;
  kode_pengajuan: string;
  nama_peminjam: string;
  no_hp_raw: string;
  no_hp_normal: string;
  alamat: string;
  book_id: string;
  request_code_id?: string | null;
  tanggal_rencana_kembali: string | null;
  approved_at?: string | null;
  tanggal_serah_terima: string | null;
  tanggal_jatuh_tempo: string | null;
  batas_kembali_at?: string | null;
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
  book?: BookSummary | null;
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
