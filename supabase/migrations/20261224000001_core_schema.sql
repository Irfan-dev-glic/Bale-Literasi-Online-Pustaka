-- Lapak Baca - Bale Literasi
-- Migrasi 1: tipe enum dan tabel inti
-- BELUM DIJALANKAN/DIUJI. Jalankan lewat Supabase SQL Editor atau CLI.

create extension if not exists "pgcrypto";

-- ===== ENUM =====
create type book_status as enum ('aktif', 'diarsipkan');

create type loan_status as enum (
  'menunggu_verifikasi',
  'disetujui',
  'ditolak',
  'dibatalkan',
  'dipinjam',
  'dikembalikan',
  'hilang'
);
-- Catatan: 'terlambat' sengaja TIDAK disimpan. Dihitung dinamis dari
-- due_at + jam akhir kegiatan + zona waktu Asia/Makassar.

create type book_condition as enum ('baik', 'perlu_pemeriksaan', 'rusak', 'hilang');

create type request_code_status as enum ('aktif', 'terpakai', 'kedaluwarsa');

create type submission_status as enum (
  'diterima',
  'diproses',
  'kode_tidak_valid',
  'kode_kedaluwarsa',
  'data_tidak_valid',
  'gagal'
);

-- ===== FUNGSI updated_at =====
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ===== admin_profiles =====
create table admin_profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  full_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_admin_profiles_updated
  before update on admin_profiles
  for each row execute function set_updated_at();

-- ===== books =====
create table books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  author text not null,
  publisher text,
  published_year int,
  category text,
  isbn text,
  synopsis text,
  cover_url text,
  shelf_location text,
  total_stock int not null default 1,
  available_stock int not null default 1,
  status book_status not null default 'aktif',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint books_total_stock_nonneg check (total_stock >= 0),
  constraint books_available_nonneg check (available_stock >= 0),
  constraint books_available_le_total check (available_stock <= total_stock),
  constraint books_year_valid check (published_year is null or published_year between 1000 and 2100)
);
create trigger trg_books_updated
  before update on books
  for each row execute function set_updated_at();

-- ===== request_codes =====
create table request_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  book_id uuid not null references books(id) on delete restrict,
  status request_code_status not null default 'aktif',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  constraint request_codes_expiry_after_create check (expires_at > created_at)
);

-- ===== form_submissions =====
create table form_submissions (
  id uuid primary key default gen_random_uuid(),
  -- ID respons unik dari Google Form (bukan timestamp saja)
  external_response_id text not null unique,
  request_code_id uuid references request_codes(id) on delete restrict,
  submitted_code text,
  payload jsonb not null,
  status submission_status not null default 'diterima',
  failure_reason text,
  retry_count int not null default 0,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  constraint form_submissions_retry_nonneg check (retry_count >= 0)
);

-- ===== settings (satu baris) =====
create table settings (
  id int primary key default 1,
  timezone text not null default 'Asia/Makassar',
  -- Jadwal kegiatan: hari (0=Minggu..6=Sabtu), jam mulai & akhir.
  -- Jadwal bisa berubah; jangan ditanam di kode.
  activity_days int[] not null default '{6,0}',
  activity_start_time time,
  activity_end_time time,
  google_form_url text,
  -- Konfigurasi prototype, BUKAN aturan komunitas yang sudah disepakati.
  request_code_ttl_minutes int not null default 60,
  community_name text not null default 'Bale Literasi',
  updated_at timestamptz not null default now(),
  constraint settings_single_row check (id = 1),
  constraint settings_ttl_positive check (request_code_ttl_minutes > 0)
);
create trigger trg_settings_updated
  before update on settings
  for each row execute function set_updated_at();

-- ===== loans =====
create table loans (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references books(id) on delete restrict,
  form_submission_id uuid unique references form_submissions(id) on delete restrict,
  borrower_name text not null,
  phone_raw text not null,
  phone_normalized text not null,
  address text not null,
  planned_return_date date,
  status loan_status not null default 'menunggu_verifikasi',
  rejection_reason text,
  approved_at timestamptz,
  approved_by uuid references admin_profiles(id),
  handed_over_at timestamptz,
  handed_over_by uuid references admin_profiles(id),
  -- Tanggal jatuh tempo resmi (tanggal lokal WITA), dihitung saat serah-terima
  due_date date,
  returned_at timestamptz,
  returned_by uuid references admin_profiles(id),
  return_condition book_condition,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint loans_phone_not_empty check (length(phone_normalized) >= 9),
  constraint loans_rejection_needs_reason check (
    status <> 'ditolak' or (rejection_reason is not null and length(trim(rejection_reason)) > 0)
  ),
  constraint loans_handover_needs_due check (
    status not in ('dipinjam') or (handed_over_at is not null and due_date is not null)
  ),
  constraint loans_returned_needs_time check (
    status <> 'dikembalikan' or (returned_at is not null and return_condition is not null)
  )
);
create trigger trg_loans_updated
  before update on loans
  for each row execute function set_updated_at();

-- ===== loan_events =====
create table loan_events (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references loans(id) on delete restrict,
  event_type text not null,
  from_status loan_status,
  to_status loan_status,
  actor_admin_id uuid references admin_profiles(id),
  -- null berarti dilakukan oleh sistem
  note text,
  created_at timestamptz not null default now()
);

-- ===== activity_logs =====
create table activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_admin_id uuid references admin_profiles(id),
  action text not null,
  entity_type text,
  entity_id uuid,
  details jsonb,
  note text,
  created_at timestamptz not null default now()
);
