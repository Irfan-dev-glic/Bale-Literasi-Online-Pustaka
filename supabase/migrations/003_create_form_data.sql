-- Migration 003: Data kode pengajuan sementara & respons Google Form

-- Tabel borrow_codes (kode pengajuan sementara dari /pinjam/[kode], terpisah dari nomor HP)
create table if not exists public.borrow_codes (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  book_id uuid not null references public.books(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_borrow_codes_kode on public.borrow_codes(kode);
create index if not exists idx_borrow_codes_book_id on public.borrow_codes(book_id);

-- Tabel form_submissions (log mentah webhook & import manual anti-duplikasi)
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

-- Hubungkan FK antara loans dan form_submissions
alter table public.loans
  drop constraint if exists fk_loans_submission;
alter table public.loans
  add constraint fk_loans_submission
  foreign key (submission_id) references public.form_submissions(id) on delete set null;

alter table public.form_submissions
  drop constraint if exists fk_form_submissions_loan;
alter table public.form_submissions
  add constraint fk_form_submissions_loan
  foreign key (loan_id) references public.loans(id) on delete set null;
