export interface PublicSettings {
  nama_komunitas: string;
  alamat_komunitas: string;
  kontak_publik: string;
  hari_kegiatan: string[];
  jam_mulai: string;
  jam_selesai: string;
  konfirmasi_jam_selesai: boolean;
  zona_waktu?: string;
  request_code_ttl_hours?: number;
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
  prosedur_buku_hilang_note?: string;
  prosedur_buku_hilang_final?: boolean;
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

export interface ActivityLog {
  id: string;
  admin_id: string | null;
  aksi: string;
  entitas: string;
  entitas_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}
