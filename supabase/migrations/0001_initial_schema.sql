-- Migration 0001: Skema Awal Lapak Baca — Bale Literasi
-- Jalankan di Supabase SQL Editor atau melalui Supabase CLI (`supabase db push`)

create extension if not exists "pgcrypto";

-- Helper function untuk update kolom updated_at otomatis
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Tabel admin_profiles (maksimal 3 admin sesuai scope MVP)
create table if not exists public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  nama text not null,
  email text not null unique,
  kontak_internal text,
  peran text not null default 'admin' check (peran in ('admin', 'koordinator')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_admin_profiles_updated_at
  before update on public.admin_profiles
  for each row execute function public.set_updated_at();

create index if not exists idx_admin_profiles_auth_user_id on public.admin_profiles(auth_user_id);

-- Helper fungsi RLS untuk cek apakah user saat ini adalah admin aktif
create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles
    where auth_user_id = auth.uid()
      and is_active = true
  );
$$;

-- 2. Tabel books
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  slug text not null unique,
  penulis text not null,
  penerbit text,
  tahun_terbit integer check (tahun_terbit is null or (tahun_terbit >= 1800 and tahun_terbit <= 2100)),
  kategori text not null,
  isbn text,
  sinopsis text,
  cover_url text,
  lokasi_rak text not null default 'Rak Utama',
  stok_total integer not null default 1 check (stok_total >= 0),
  stok_tersedia integer not null default 1 check (stok_tersedia >= 0),
  stok_perbaikan integer not null default 0 check (stok_perbaikan >= 0),
  status text not null default 'tersedia' check (status in ('tersedia', 'dalam_perbaikan', 'nonaktif')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_books_stock_consistency check (stok_tersedia + stok_perbaikan <= stok_total)
);

create trigger trg_books_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

create index if not exists idx_books_slug on public.books(slug);
create index if not exists idx_books_kategori on public.books(kategori);
create index if not exists idx_books_status on public.books(status);
create index if not exists idx_books_featured on public.books(is_featured) where is_featured = true;

-- 3. Tabel settings (baris tunggal id = 1)
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  nama_komunitas text not null default 'Lapak Baca — Bale Literasi',
  alamat_komunitas text not null default 'Panggung Penghormatan, Desa Anjani, Kecamatan Suralaga, Kabupaten Lombok Timur, NTB 83652',
  kontak_publik text not null default 'TODO: Isi kontak resmi komunitas Bale Literasi',
  hari_kegiatan text[] not null default array['Sabtu', 'Minggu'],
  jam_mulai text not null default '16:00',
  jam_selesai text not null default '18:00',
  konfirmasi_jam_selesai boolean not null default false,
  google_form_url text not null default '',
  google_sheet_url text not null default '',
  prefill_kode_entry text not null default '',
  prefill_buku_entry text not null default '',
  privasi_ringkas text not null default 'Data nama, nomor HP, dan alamat hanya digunakan untuk verifikasi serta pencatatan peminjaman buku Bale Literasi, dan tidak ditampilkan ke publik.',
  -- Placeholder keputusan terbuka (jangan mengarang aturan sebelum disepakati komunitas)
  batas_batal_reservasi_note text not null default 'TODO: Belum ditetapkan — tentukan batas waktu reservasi yang belum diambil sebelum admin boleh membatalkan (jangan gunakan batas dua sesi sebelum disepakati).',
  batas_batal_reservasi_final boolean not null default false,
  penanganan_libur_note text not null default 'TODO: Belum ditetapkan — tentukan penanganan tanggal jatuh tempo jika kegiatan libur/berubah tanpa memperpanjang batas 7 hari secara diam-diam.',
  penanganan_libur_final boolean not null default false,
  masa_simpan_data_note text not null default 'TODO: Belum ditetapkan — tentukan lama penyimpanan dan jadwal penghapusan data pribadi peminjam setelah transaksi selesai.',
  masa_simpan_data_final boolean not null default false,
  kebijakan_pengajuan_ganda_note text not null default 'TODO: Belum ditetapkan — rekomendasi MVP: tidak menyetujui pengajuan baru sebelum pinjaman aktif selesai; kebijakan antrean menunggu perlu disepakati.',
  kebijakan_pengajuan_ganda_final boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.admin_profiles(id)
);

create trigger trg_settings_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

-- Pastikan baris settings default selalu ada
insert into public.settings (id)
values (1)
on conflict (id) do nothing;

-- 4. Tabel borrow_codes (kode pengajuan sementara dari /pinjam/[kode], terpisah dari nomor HP)
create table if not exists public.borrow_codes (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  book_id uuid not null references public.books(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_borrow_codes_kode on public.borrow_codes(kode);
create index if not exists idx_borrow_codes_book_id on public.borrow_codes(book_id);

-- 5. Tabel form_submissions (log mentah webhook & import manual anti-duplikasi)
create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  id_respons_unik text not null unique,
  kode_pengajuan text,
  sumber text not null default 'webhook' check (sumber in ('webhook', 'manual_import')),
  raw_payload jsonb not null,
  status_pemrosesan text not null default 'pending' check (status_pemrosesan in ('pending', 'processed', 'failed', 'duplicate_ignored')),
  pesan_error text,
  loan_id uuid,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists idx_form_submissions_status on public.form_submissions(status_pemrosesan);
create index if not exists idx_form_submissions_kode on public.form_submissions(kode_pengajuan);
create index if not exists idx_form_submissions_created_at on public.form_submissions(created_at desc);

-- 6. Tabel loans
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
  submission_id uuid references public.form_submissions(id) on delete set null,
  approved_by uuid references public.admin_profiles(id),
  handed_over_by uuid references public.admin_profiles(id),
  returned_to uuid references public.admin_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

-- Tambahkan FK dari form_submissions.loan_id ke loans.id
alter table public.form_submissions
  drop constraint if exists fk_form_submissions_loan;
alter table public.form_submissions
  add constraint fk_form_submissions_loan
  foreign key (loan_id) references public.loans(id) on delete set null;

-- 7. Tabel loan_events
create table if not exists public.loan_events (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  jenis_peristiwa text not null,
  admin_id uuid references public.admin_profiles(id),
  keterangan text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_loan_events_loan_id on public.loan_events(loan_id, created_at desc);

-- 8. Tabel activity_logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admin_profiles(id),
  aksi text not null,
  entitas text not null,
  entitas_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at desc);
create index if not exists idx_activity_logs_entitas on public.activity_logs(entitas, entitas_id);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Prinsip: Tidak ada data pribadi peminjam (loans, form_submissions, dll) yang dapat diakses publik.
-- =============================================================================

alter table public.admin_profiles enable row level security;
alter table public.books enable row level security;
alter table public.settings enable row level security;
alter table public.borrow_codes enable row level security;
alter table public.form_submissions enable row level security;
alter table public.loans enable row level security;
alter table public.loan_events enable row level security;
alter table public.activity_logs enable row level security;

-- books: publik hanya bisa melihat buku non-nonaktif; admin aktif punya akses penuh
create policy "Public can read visible books"
  on public.books for select
  using (status <> 'nonaktif');

create policy "Active admins can manage books"
  on public.books for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- admin_profiles: hanya admin aktif yang dapat membaca; koordinator/admin aktif bisa update profil sendiri
create policy "Active admins can read admin profiles"
  on public.admin_profiles for select
  using (public.is_active_admin());

create policy "Active admins can update own profile"
  on public.admin_profiles for update
  using (auth.uid() = auth_user_id and public.is_active_admin())
  with check (auth.uid() = auth_user_id and public.is_active_admin());

-- settings: hanya admin aktif yang dapat membaca dan mengubah langsung tabel settings
-- (Halaman publik mengakses data aman melalui RPC get_public_settings() atau query server-side terbatas)
create policy "Active admins can manage settings"
  on public.settings for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- borrow_codes: akses hanya via server service role atau admin aktif
create policy "Active admins can read borrow codes"
  on public.borrow_codes for select
  using (public.is_active_admin());

-- form_submissions, loans, loan_events, activity_logs: KHUSUS admin aktif
create policy "Active admins can manage form submissions"
  on public.form_submissions for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "Active admins can manage loans"
  on public.loans for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "Active admins can manage loan events"
  on public.loan_events for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "Active admins can manage activity logs"
  on public.activity_logs for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Storage bucket untuk sampul buku (opsional dijalankan di Supabase)
insert into storage.buckets (id, name, public)
values ('book-covers', 'book-covers', true)
on conflict (id) do nothing;

create policy "Public read book covers"
  on storage.objects for select
  using (bucket_id = 'book-covers');

create policy "Active admins upload book covers"
  on storage.objects for insert
  with check (bucket_id = 'book-covers' and public.is_active_admin());

create policy "Active admins update book covers"
  on storage.objects for update
  using (bucket_id = 'book-covers' and public.is_active_admin());

create policy "Active admins delete book covers"
  on storage.objects for delete
  using (bucket_id = 'book-covers' and public.is_active_admin());
