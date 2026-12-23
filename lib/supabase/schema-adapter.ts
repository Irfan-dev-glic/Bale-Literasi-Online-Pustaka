import { SAMPLE_PUBLIC_SETTINGS } from '@/lib/sample-data';
import type {
  AdminProfile,
  AdminSettings,
  Book,
  FormSubmission,
  Loan,
  LoanEvent,
  LoanStatus,
  PublicSettings,
  ReturnCondition,
  SubmissionProcessingStatus,
} from '@/types/database';

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function mapActivityDaysToNames(days: unknown): string[] {
  if (!Array.isArray(days) || days.length === 0) {
    return ['Sabtu', 'Minggu'];
  }
  return days.map((d) => {
    if (typeof d === 'number' && DAY_NAMES[d]) return DAY_NAMES[d];
    return String(d);
  });
}

export function mapDayNamesToNumbers(names: string[]): number[] {
  const mapped = names
    .map((n) => DAY_NAMES.findIndex((d) => d.toLowerCase() === n.trim().toLowerCase()))
    .filter((idx) => idx >= 0);
  return mapped.length > 0 ? Array.from(new Set(mapped)) : [6, 0];
}

export function formatTimeHHMM(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  return value.trim().slice(0, 5);
}

export function mapDbBookToBook(row: Record<string, unknown>): Book {
  const totalStock = Number(row.total_stock ?? row.stok_total ?? 1);
  const availableStock = Number(row.available_stock ?? row.stok_tersedia ?? 0);
  const dbStatus = String(row.status ?? 'aktif');

  const uiStatus: Book['status'] =
    dbStatus === 'diarsipkan' || dbStatus === 'nonaktif'
      ? 'nonaktif'
      : dbStatus === 'dalam_perbaikan'
        ? 'dalam_perbaikan'
        : 'tersedia';

  return {
    id: String(row.id),
    judul: String(row.title ?? row.judul ?? ''),
    slug: String(row.slug ?? ''),
    penulis: String(row.author ?? row.penulis ?? ''),
    penerbit: (row.publisher ?? row.penerbit ?? null) as string | null,
    tahun_terbit:
      row.published_year != null
        ? Number(row.published_year)
        : row.tahun_terbit != null
          ? Number(row.tahun_terbit)
          : null,
    kategori: String(row.category ?? row.kategori ?? 'Umum'),
    isbn: (row.isbn ?? null) as string | null,
    sinopsis: (row.synopsis ?? row.sinopsis ?? null) as string | null,
    cover_url: (row.cover_url ?? null) as string | null,
    lokasi_rak: String(row.shelf_location ?? row.lokasi_rak ?? 'Rak Utama'),
    stok_total: totalStock,
    stok_tersedia: availableStock,
    stok_perbaikan: Number(row.stok_perbaikan ?? 0),
    status: uiStatus,
    is_featured: Boolean(row.is_featured ?? availableStock > 0),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

export function mapBookInputToDb(input: {
  judul: string;
  slug?: string;
  penulis: string;
  penerbit?: string | null;
  tahun_terbit?: number | null;
  kategori: string;
  isbn?: string | null;
  sinopsis?: string | null;
  cover_url?: string | null;
  lokasi_rak: string;
  stok_total: number;
  stok_tersedia: number;
  status: 'tersedia' | 'dalam_perbaikan' | 'nonaktif';
}) {
  const isArchived = input.status === 'nonaktif';
  return {
    title: input.judul,
    ...(input.slug ? { slug: input.slug } : {}),
    author: input.penulis,
    publisher: input.penerbit || null,
    published_year: input.tahun_terbit ?? null,
    category: input.kategori,
    isbn: input.isbn || null,
    synopsis: input.sinopsis || null,
    cover_url: input.cover_url || null,
    shelf_location: input.lokasi_rak,
    total_stock: input.stok_total,
    available_stock: input.stok_tersedia,
    status: isArchived ? 'diarsipkan' : 'aktif',
    archived_at: isArchived ? new Date().toISOString() : null,
  };
}

export function mapDbAdminProfile(row: Record<string, unknown>): AdminProfile {
  const id = String(row.id ?? row.auth_user_id ?? '');
  return {
    id,
    auth_user_id: String(row.auth_user_id ?? id),
    nama: String(row.full_name ?? row.nama ?? 'Admin'),
    email: String(row.email ?? ''),
    kontak_internal: (row.kontak_internal ?? null) as string | null,
    peran: row.peran === 'koordinator' ? 'koordinator' : 'admin',
    is_active: Boolean(row.is_active ?? true),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

export function mapDbSettingsToPublic(row: Record<string, unknown> | null | undefined): PublicSettings {
  if (!row) return SAMPLE_PUBLIC_SETTINGS;

  const startRaw = row.activity_start_time ?? row.jam_mulai;
  const endRaw = row.activity_end_time ?? row.jam_selesai;
  const community = String(row.community_name ?? row.nama_komunitas ?? 'Lapak Baca — Bale Literasi');
  const displayName = community.toLowerCase().includes('lapak baca')
    ? community
    : `Lapak Baca — ${community}`;

  const ttlMinutes =
    typeof row.request_code_ttl_minutes === 'number' ? row.request_code_ttl_minutes : 60;

  return {
    nama_komunitas: displayName,
    alamat_komunitas: String(row.alamat_komunitas ?? SAMPLE_PUBLIC_SETTINGS.alamat_komunitas),
    kontak_publik: String(row.kontak_publik ?? SAMPLE_PUBLIC_SETTINGS.kontak_publik),
    hari_kegiatan: row.hari_kegiatan
      ? (row.hari_kegiatan as string[])
      : mapActivityDaysToNames(row.activity_days),
    jam_mulai: formatTimeHHMM(startRaw, SAMPLE_PUBLIC_SETTINGS.jam_mulai),
    jam_selesai: formatTimeHHMM(endRaw, SAMPLE_PUBLIC_SETTINGS.jam_selesai),
    konfirmasi_jam_selesai: Boolean(row.konfirmasi_jam_selesai ?? Boolean(endRaw)),
    zona_waktu: String(row.timezone ?? row.zona_waktu ?? 'Asia/Makassar'),
    request_code_ttl_hours: Math.max(1, Math.round(ttlMinutes / 60)),
    google_form_url: String(row.google_form_url ?? ''),
    prefill_kode_entry: String(row.prefill_kode_entry ?? ''),
    prefill_buku_entry: String(row.prefill_buku_entry ?? ''),
    privasi_ringkas: String(row.privasi_ringkas ?? SAMPLE_PUBLIC_SETTINGS.privasi_ringkas),
    masa_simpan_data_note: String(
      row.masa_simpan_data_note ?? SAMPLE_PUBLIC_SETTINGS.masa_simpan_data_note
    ),
  };
}

export function mapDbSettingsToAdmin(row: Record<string, unknown> | null | undefined): AdminSettings {
  const pub = mapDbSettingsToPublic(row);
  return {
    ...pub,
    id: 1,
    google_sheet_url: String(row?.google_sheet_url ?? ''),
    batas_batal_reservasi_note: String(
      row?.batas_batal_reservasi_note ??
        'TODO: Belum ditetapkan — tentukan batas waktu reservasi yang belum diambil sebelum boleh dibatalkan.'
    ),
    batas_batal_reservasi_final: Boolean(row?.batas_batal_reservasi_final ?? false),
    penanganan_libur_note: String(
      row?.penanganan_libur_note ??
        'TODO: Belum ditetapkan — tentukan penanganan jika Lapak Baca libur pada hari jatuh tempo.'
    ),
    penanganan_libur_final: Boolean(row?.penanganan_libur_final ?? false),
    masa_simpan_data_final: Boolean(row?.masa_simpan_data_final ?? false),
    kebijakan_pengajuan_ganda_note: String(
      row?.kebijakan_pengajuan_ganda_note ??
        'TODO: Belum ditetapkan — tentukan kebijakan beberapa pengajuan menunggu dari orang yang sama.'
    ),
    kebijakan_pengajuan_ganda_final: Boolean(row?.kebijakan_pengajuan_ganda_final ?? false),
    prosedur_buku_hilang_note: String(
      row?.prosedur_buku_hilang_note ??
        'TODO: Belum ditetapkan — tentukan prosedur penyelesaian tanggung jawab jika buku hilang.'
    ),
    prosedur_buku_hilang_final: Boolean(row?.prosedur_buku_hilang_final ?? false),
    updated_at: String(row?.updated_at ?? new Date().toISOString()),
    updated_by: (row?.updated_by ?? null) as string | null,
  };
}

export function mapDbSubmissionStatus(dbStatus: string): SubmissionProcessingStatus {
  switch (dbStatus) {
    case 'diproses':
    case 'processed':
      return 'processed';
    case 'kode_tidak_valid':
      return 'kode_tidak_valid';
    case 'kode_kedaluwarsa':
      return 'kode_kedaluwarsa';
    case 'data_tidak_valid':
    case 'gagal':
    case 'failed':
      return 'failed';
    case 'duplicate_ignored':
      return 'duplicate_ignored';
    default:
      return 'pending';
  }
}

export function mapDbFormSubmission(row: Record<string, unknown>): FormSubmission {
  const payload = (row.payload ?? row.raw_payload ?? {}) as Record<string, unknown>;
  const submittedCode =
    (row.submitted_code as string | null) ??
    (row.kode_pengajuan as string | null) ??
    (typeof payload.kode_pengajuan === 'string' ? payload.kode_pengajuan : null);

  return {
    id: String(row.id),
    id_respons_unik: String(row.external_response_id ?? row.id_respons_unik ?? ''),
    kode_pengajuan: submittedCode,
    sumber: row.sumber === 'manual_import' ? 'manual_import' : 'webhook',
    raw_payload: payload,
    status_pemrosesan: mapDbSubmissionStatus(
      String(row.status ?? row.status_pemrosesan ?? 'diterima')
    ),
    pesan_error: (row.failure_reason ?? row.pesan_error ?? null) as string | null,
    loan_id: (row.loan_id ?? null) as string | null,
    created_at: String(row.received_at ?? row.created_at ?? new Date().toISOString()),
    processed_at: (row.processed_at ?? null) as string | null,
  };
}

export function mapDbLoanToLoan(row: Record<string, unknown>): Loan {
  const rawBook = Array.isArray(row.book) ? row.book[0] : row.book;
  const bookObj = rawBook && typeof rawBook === 'object' ? mapDbBookToBook(rawBook as Record<string, unknown>) : null;
  const rawSubmission = Array.isArray(row.form_submission)
    ? row.form_submission[0]
    : row.form_submission;
  const subObj =
    rawSubmission && typeof rawSubmission === 'object'
      ? (rawSubmission as Record<string, unknown>)
      : null;

  const rawCondition = row.return_condition ?? row.kondisi_kembali;
  const mappedCondition: ReturnCondition | null =
    rawCondition === 'baik'
      ? 'baik'
      : rawCondition === 'hilang'
        ? 'hilang'
        : rawCondition === 'perlu_pemeriksaan' || rawCondition === 'rusak'
          ? 'perlu_pemeriksaan'
          : null;

  const kodePengajuan =
    (row.kode_pengajuan as string | undefined) ??
    (subObj?.submitted_code as string | undefined) ??
    '—';

  return {
    id: String(row.id),
    kode_pengajuan: kodePengajuan,
    nama_peminjam: String(row.borrower_name ?? row.nama_peminjam ?? ''),
    no_hp_raw: String(row.phone_raw ?? row.no_hp_raw ?? ''),
    no_hp_normal: String(row.phone_normalized ?? row.no_hp_normal ?? ''),
    alamat: String(row.address ?? row.alamat ?? ''),
    book_id: String(row.book_id),
    request_code_id: (subObj?.request_code_id ?? row.request_code_id ?? null) as string | null,
    tanggal_rencana_kembali: (row.planned_return_date ?? row.tanggal_rencana_kembali ?? null) as string | null,
    approved_at: (row.approved_at ?? null) as string | null,
    tanggal_serah_terima: (row.handed_over_at ?? row.tanggal_serah_terima ?? null) as string | null,
    tanggal_jatuh_tempo: (row.due_date ?? row.tanggal_jatuh_tempo ?? null) as string | null,
    batas_kembali_at: (row.batas_kembali_at ?? null) as string | null,
    tanggal_kembali_aktual: (row.returned_at ?? row.tanggal_kembali_aktual ?? null) as string | null,
    status: String(row.status) as LoanStatus,
    kondisi_kembali: mappedCondition,
    catatan_admin:
      ((row.admin_note ?? row.rejection_reason ?? row.catatan_admin) as string | null) ?? null,
    id_respons_form:
      ((subObj?.external_response_id ?? row.id_respons_form) as string | null) ?? null,
    submission_id: (row.form_submission_id ?? row.submission_id ?? null) as string | null,
    approved_by: (row.approved_by ?? null) as string | null,
    handed_over_by: (row.handed_over_by ?? null) as string | null,
    returned_to: (row.returned_by ?? row.returned_to ?? null) as string | null,
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
    book: bookObj
      ? {
          id: bookObj.id,
          judul: bookObj.judul,
          slug: bookObj.slug,
          penulis: bookObj.penulis,
          lokasi_rak: bookObj.lokasi_rak,
          stok_tersedia: bookObj.stok_tersedia,
          stok_total: bookObj.stok_total,
        }
      : null,
  };
}

export function mapDbLoanEvent(row: Record<string, unknown>): LoanEvent {
  return {
    id: String(row.id),
    loan_id: String(row.loan_id),
    jenis_peristiwa: String(row.event_type ?? row.jenis_peristiwa ?? ''),
    admin_id: (row.actor_admin_id ?? row.admin_id ?? null) as string | null,
    keterangan: (row.note ?? row.keterangan ?? null) as string | null,
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}
