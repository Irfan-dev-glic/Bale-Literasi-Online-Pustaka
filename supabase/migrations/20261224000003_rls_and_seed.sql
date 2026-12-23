-- Migrasi 3: Row Level Security dan data contoh
-- BELUM DIJALANKAN/DIUJI.
-- Prinsip: akses data pribadi hanya lewat server (service role) dan admin aktif.
-- Backend memakai SUPABASE_SERVICE_ROLE_KEY hanya di server.

alter table admin_profiles   enable row level security;
alter table books            enable row level security;
alter table request_codes    enable row level security;
alter table form_submissions enable row level security;
alter table loans            enable row level security;
alter table loan_events      enable row level security;
alter table settings         enable row level security;
alter table activity_logs    enable row level security;

-- Katalog publik: hanya buku aktif, TANPA data peminjam (tabel loans tidak dibuka).
create policy "public can read active books"
  on books for select
  using (status = 'aktif');

-- Admin aktif: baca semua
create policy "admin read books"        on books            for select using (is_active_admin());
create policy "admin read loans"        on loans            for select using (is_active_admin());
create policy "admin read events"       on loan_events      for select using (is_active_admin());
create policy "admin read submissions"  on form_submissions for select using (is_active_admin());
create policy "admin read codes"        on request_codes    for select using (is_active_admin());
create policy "admin read settings"     on settings         for select using (is_active_admin());
create policy "admin read logs"         on activity_logs    for select using (is_active_admin());
create policy "admin read own profile"  on admin_profiles   for select
  using (id = auth.uid() or is_active_admin());

-- Penulisan (insert/update/delete) dilakukan lewat backend dengan service role,
-- yang melewati RLS. Tidak ada policy tulis untuk anon/authenticated.

-- ===== Pengaturan awal =====
insert into settings (id, activity_start_time, activity_end_time, google_form_url)
values (1, '16:00', '18:00', null)
on conflict (id) do nothing;
-- Jam 16:00-18:00 hanyalah nilai awal sesuai jadwal normal. Admin harus
-- memverifikasi dan dapat mengubahnya.

-- ===== DATA CONTOH (hanya untuk pengujian prototype) =====
insert into books (slug, title, author, publisher, published_year, category, synopsis, total_stock, available_stock)
values
  ('contoh-buku-1', 'Contoh Buku Satu', 'Penulis A', 'Penerbit X', 2020, 'Fiksi',
   'Sinopsis contoh untuk pengujian.', 2, 2),
  ('contoh-buku-2', 'Contoh Buku Dua', 'Penulis B', 'Penerbit Y', 2018, 'Nonfiksi',
   'Sinopsis contoh kedua.', 1, 1)
on conflict (slug) do nothing;
