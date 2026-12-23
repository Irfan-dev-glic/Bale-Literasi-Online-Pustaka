-- Migration 002: Struktur data peminjaman Lapak Baca — Bale Literasi
-- Relasi ke form_submissions dan admin_profiles ditambahkan pada migrasi 003 dan 004.

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  kode_pengajuan text not null,
  nama_peminjam text not null,
  no_hp_raw text not null,
  no_hp_normal text not null,
  alamat text not null,
  book_id uuid not null references public.books(id) on delete restrict,
  tanggal_rencana_kembali date,
  tanggal_serah_terima timestamptz,
  tanggal_jatuh_tempo date,
  tanggal_kembali_aktual timestamptz,
  status text not null default 'menunggu_verifikasi' check (
    status in (
      'menunggu_verifikasi',
      'disetujui',
      'dibatalkan',
      'ditolak',
      'dipinjam',
      'terlambat',
      'dikembalikan'
    )
  ),
  kondisi_kembali text check (kondisi_kembali is null or kondisi_kembali in ('baik', 'perlu_pemeriksaan', 'hilang')),
  catatan_admin text,
  id_respons_form text unique,
  submission_id uuid,
  approved_by uuid,
  handed_over_by uuid,
  returned_to uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_loans_updated_at on public.loans;
create trigger trg_loans_updated_at
  before update on public.loans
  for each row execute function public.set_updated_at();

-- Partial unique index: maksimal 1 reservasi/pinjaman aktif per nomor HP ternormalisasi
create unique index if not exists idx_loans_one_active_per_phone
  on public.loans (no_hp_normal)
  where status in ('disetujui', 'dipinjam', 'terlambat');

create index if not exists idx_loans_status on public.loans(status);
create index if not exists idx_loans_book_id on public.loans(book_id);
create index if not exists idx_loans_no_hp_normal on public.loans(no_hp_normal);
create index if not exists idx_loans_kode_pengajuan on public.loans(kode_pengajuan);
create index if not exists idx_loans_jatuh_tempo on public.loans(tanggal_jatuh_tempo) where status in ('dipinjam', 'terlambat');
create index if not exists idx_loans_created_at on public.loans(created_at desc);
