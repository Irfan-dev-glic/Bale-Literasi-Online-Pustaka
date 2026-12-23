-- Migration 001: Struktur data buku Lapak Baca — Bale Literasi
-- Jalankan berurutan dari 001 sampai 005 di Supabase SQL Editor atau Supabase CLI (`supabase db push`)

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

-- Tabel books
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

drop trigger if exists trg_books_updated_at on public.books;
create trigger trg_books_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

create index if not exists idx_books_slug on public.books(slug);
create index if not exists idx_books_kategori on public.books(kategori);
create index if not exists idx_books_status on public.books(status);
create index if not exists idx_books_featured on public.books(is_featured) where is_featured = true;
