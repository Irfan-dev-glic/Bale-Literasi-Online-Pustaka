export type SubmissionProcessingStatus =
  | 'pending'
  | 'processed'
  | 'failed'
  | 'duplicate_ignored'
  | 'kode_tidak_valid'
  | 'kode_kedaluwarsa';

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

export interface BorrowCodeRecord {
  id: string;
  kode: string;
  book_id: string;
  expires_at: string;
  created_at: string;
}
