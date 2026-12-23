-- Migrasi uji koneksi awal (Opsi A): tabel todos sementara
-- Membuat tabel todos dengan 1 kolom title, 1 baris contoh, RLS baca publik, dan izin select untuk role anon.

create table if not exists public.todos (
  id bigint generated always as identity primary key,
  title text not null,
  created_at timestamptz not null default now()
);

alter table public.todos enable row level security;

drop policy if exists "Public can read todos" on public.todos;
create policy "Public can read todos"
  on public.todos for select
  using (true);

grant select on table public.todos to anon;

insert into public.todos (title)
select 'Koneksi Supabase Lapak Baca Bale Literasi berhasil'
where not exists (select 1 from public.todos);
