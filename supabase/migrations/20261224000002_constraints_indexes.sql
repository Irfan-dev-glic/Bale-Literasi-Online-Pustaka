-- Migrasi 2: constraint tingkat lanjut dan index
-- BELUM DIJALANKAN/DIUJI.

-- 1) Satu nomor HP hanya boleh punya SATU reservasi/pinjaman aktif.
--    Status aktif = disetujui atau dipinjam.
--    Ini lapisan pengaman terakhir untuk dua admin yang menyetujui bersamaan.
create unique index uq_loans_active_phone
  on loans (phone_normalized)
  where status in ('disetujui', 'dipinjam');

-- 2) Buku berstatus diarsipkan harus punya archived_at
alter table books add constraint books_archived_has_timestamp
  check ((status = 'diarsipkan') = (archived_at is not null));

-- 3) Kode pengajuan yang terpakai harus punya used_at
alter table request_codes add constraint request_codes_used_has_time
  check ((status = 'terpakai') = (used_at is not null));

-- ===== INDEX =====
create index idx_books_status on books(status);
create index idx_books_available on books(available_stock) where status = 'aktif';
create index idx_books_title_lower on books (lower(title));

create index idx_request_codes_book on request_codes(book_id);
create index idx_request_codes_expires on request_codes(expires_at) where status = 'aktif';

create index idx_form_submissions_status on form_submissions(status);
create index idx_form_submissions_code on form_submissions(request_code_id);
create index idx_form_submissions_received on form_submissions(received_at desc);

create index idx_loans_book on loans(book_id);
create index idx_loans_status on loans(status);
create index idx_loans_phone on loans(phone_normalized);
create index idx_loans_due_date on loans(due_date) where status = 'dipinjam';
create index idx_loans_created on loans(created_at desc);

create index idx_loan_events_loan on loan_events(loan_id, created_at);
create index idx_activity_logs_created on activity_logs(created_at desc);
create index idx_activity_logs_actor on activity_logs(actor_admin_id);

-- ===== Fungsi bantu: admin aktif? (dipakai RLS) =====
create or replace function is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from admin_profiles
    where id = auth.uid() and is_active = true
  );
$$;
