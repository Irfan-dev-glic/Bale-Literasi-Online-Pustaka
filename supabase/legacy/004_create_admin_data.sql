-- Migration 004: Profil admin, pengaturan operasional, FK admin, RLS, & Storage bucket

-- Tabel admin_profiles (maksimal 3 admin sesuai scope MVP)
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

drop trigger if exists trg_admin_profiles_updated_at on public.admin_profiles;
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

-- Tabel settings (baris tunggal id = 1)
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

drop trigger if exists trg_settings_updated_at on public.settings;
create trigger trg_settings_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

insert into public.settings (id)
values (1)
on conflict (id) do nothing;

-- Hubungkan FK admin pada tabel loans
alter table public.loans
  drop constraint if exists fk_loans_approved_by;
alter table public.loans
  add constraint fk_loans_approved_by
  foreign key (approved_by) references public.admin_profiles(id);

alter table public.loans
  drop constraint if exists fk_loans_handed_over_by;
alter table public.loans
  add constraint fk_loans_handed_over_by
  foreign key (handed_over_by) references public.admin_profiles(id);

alter table public.loans
  drop constraint if exists fk_loans_returned_to;
alter table public.loans
  add constraint fk_loans_returned_to
  foreign key (returned_to) references public.admin_profiles(id);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================

alter table public.admin_profiles enable row level security;
alter table public.books enable row level security;
alter table public.settings enable row level security;
alter table public.borrow_codes enable row level security;
alter table public.form_submissions enable row level security;
alter table public.loans enable row level security;

create policy "Public can read visible books"
  on public.books for select
  using (status <> 'nonaktif');

create policy "Active admins can manage books"
  on public.books for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "Active admins can read admin profiles"
  on public.admin_profiles for select
  using (public.is_active_admin());

create policy "Active admins can update own profile"
  on public.admin_profiles for update
  using (auth.uid() = auth_user_id and public.is_active_admin())
  with check (auth.uid() = auth_user_id and public.is_active_admin());

create policy "Active admins can manage settings"
  on public.settings for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "Active admins can read borrow codes"
  on public.borrow_codes for select
  using (public.is_active_admin());

create policy "Active admins can manage form submissions"
  on public.form_submissions for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "Active admins can manage loans"
  on public.loans for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Storage bucket untuk sampul buku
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
