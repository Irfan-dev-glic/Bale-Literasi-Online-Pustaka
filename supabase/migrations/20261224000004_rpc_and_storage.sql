-- Lapak Baca - Bale Literasi
-- Migrasi 4: Fungsi RPC transaksi atomik, pengaturan publik aman, & Storage sampul buku
-- Diselaraskan penuh dengan Migrasi 1–3 (enum book_status/loan_status/book_condition).
-- BELUM DIJALANKAN/DIUJI. Jalankan lewat Supabase SQL Editor atau CLI setelah Migrasi 1–3.

-- 1. Pengaturan publik non-sensitif
create or replace function public.get_public_settings()
returns table (
  community_name text,
  timezone text,
  activity_days int[],
  activity_start_time time,
  activity_end_time time,
  google_form_url text,
  request_code_ttl_minutes int
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.community_name,
    s.timezone,
    s.activity_days,
    s.activity_start_time,
    s.activity_end_time,
    s.google_form_url,
    s.request_code_ttl_minutes
  from public.settings s
  where s.id = 1;
$$;

grant execute on function public.get_public_settings() to anon, authenticated, service_role;

-- 2. Persetujuan peminjaman (menunggu_verifikasi -> disetujui)
-- Menggunakan FOR UPDATE pada loans & books serta advisory lock pada phone_normalized.
create or replace function public.approve_loan_tx(
  p_loan_id uuid,
  p_admin_id uuid,
  p_note text default null
)
returns public.loans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loan public.loans;
  v_book public.books;
  v_active_count int;
begin
  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Pengajuan peminjaman tidak ditemukan.';
  end if;
  if v_loan.status <> 'menunggu_verifikasi' then
    raise exception 'Hanya pengajuan menunggu_verifikasi yang dapat disetujui (status saat ini: %).', v_loan.status;
  end if;

  -- Kunci paralel berbasis nomor HP ternormalisasi
  perform pg_advisory_xact_lock(hashtext('lapak_baca_phone:' || v_loan.phone_normalized));

  select * into v_book from public.books where id = v_loan.book_id for update;
  if not found then
    raise exception 'Buku terkait tidak ditemukan.';
  end if;
  if v_book.status <> 'aktif' then
    raise exception 'Buku telah diarsipkan sehingga tidak dapat dipinjam.';
  end if;
  if v_book.available_stock < 1 then
    raise exception 'Stok tersedia buku "%" sudah habis (0).', v_book.title;
  end if;

  select count(*) into v_active_count
  from public.loans
  where phone_normalized = v_loan.phone_normalized
    and status in ('disetujui', 'dipinjam')
    and id <> v_loan.id;

  if v_active_count > 0 then
    raise exception 'Nomor HP % masih memiliki reservasi atau pinjaman aktif.', v_loan.phone_normalized;
  end if;

  update public.books
  set available_stock = available_stock - 1
  where id = v_book.id;

  update public.loans
  set
    status = 'disetujui',
    approved_at = now(),
    approved_by = p_admin_id,
    admin_note = coalesce(nullif(trim(p_note), ''), admin_note)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, event_type, from_status, to_status, actor_admin_id, note)
  values (
    v_loan.id,
    'approved_reserved',
    'menunggu_verifikasi',
    'disetujui',
    p_admin_id,
    coalesce(nullif(trim(p_note), ''), 'Pengajuan disetujui dan 1 stok buku ditahan sebagai reservasi.')
  );

  insert into public.activity_logs (actor_admin_id, action, entity_type, entity_id, details, note)
  values (
    p_admin_id,
    'approve_loan',
    'loans',
    v_loan.id,
    jsonb_build_object('book_id', v_book.id, 'available_stock_after', v_book.available_stock - 1),
    p_note
  );

  return v_loan;
end;
$$;

-- 3. Tolak pengajuan (menunggu_verifikasi -> ditolak)
create or replace function public.reject_loan_tx(
  p_loan_id uuid,
  p_admin_id uuid,
  p_reason text
)
returns public.loans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loan public.loans;
begin
  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'Alasan penolakan wajib diisi minimal 3 karakter.';
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Pengajuan tidak ditemukan.';
  end if;
  if v_loan.status <> 'menunggu_verifikasi' then
    raise exception 'Hanya pengajuan menunggu_verifikasi yang dapat ditolak.';
  end if;

  update public.loans
  set
    status = 'ditolak',
    rejection_reason = trim(p_reason),
    admin_note = trim(p_reason)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, event_type, from_status, to_status, actor_admin_id, note)
  values (v_loan.id, 'rejected', 'menunggu_verifikasi', 'ditolak', p_admin_id, trim(p_reason));

  insert into public.activity_logs (actor_admin_id, action, entity_type, entity_id, note)
  values (p_admin_id, 'reject_loan', 'loans', v_loan.id, trim(p_reason));

  return v_loan;
end;
$$;

-- 4. Batalkan reservasi (menunggu_verifikasi / disetujui -> dibatalkan)
create or replace function public.cancel_loan_tx(
  p_loan_id uuid,
  p_admin_id uuid,
  p_reason text
)
returns public.loans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loan public.loans;
  v_book public.books;
  v_prev_status public.loan_status;
  v_restored boolean := false;
begin
  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'Alasan pembatalan wajib diisi minimal 3 karakter.';
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Data peminjaman tidak ditemukan.';
  end if;
  if v_loan.status not in ('menunggu_verifikasi', 'disetujui') then
    raise exception 'Pembatalan hanya dapat dilakukan sebelum serah-terima (status saat ini: %).', v_loan.status;
  end if;

  v_prev_status := v_loan.status;

  if v_prev_status = 'disetujui' then
    select * into v_book from public.books where id = v_loan.book_id for update;
    if v_book.available_stock + 1 > v_book.total_stock then
      raise exception 'Inkonsistensi stok terdeteksi saat mengembalikan reservasi.';
    end if;
    update public.books set available_stock = available_stock + 1 where id = v_book.id;
    v_restored := true;
  end if;

  update public.loans
  set status = 'dibatalkan', admin_note = trim(p_reason)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, event_type, from_status, to_status, actor_admin_id, note)
  values (v_loan.id, 'cancelled', v_prev_status, 'dibatalkan', p_admin_id, trim(p_reason));

  insert into public.activity_logs (actor_admin_id, action, entity_type, entity_id, details, note)
  values (
    p_admin_id,
    'cancel_loan',
    'loans',
    v_loan.id,
    jsonb_build_object('stock_restored', v_restored),
    trim(p_reason)
  );

  return v_loan;
end;
$$;

-- 5. Catat serah-terima (disetujui -> dipinjam; stok TIDAK dikurangi lagi)
-- due_date = tanggal lokal zona waktu settings.timezone (Asia/Makassar) + 7 hari kalender.
create or replace function public.handover_loan_tx(
  p_loan_id uuid,
  p_admin_id uuid,
  p_handover_at timestamptz default now(),
  p_note text default null
)
returns public.loans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loan public.loans;
  v_settings public.settings;
  v_tz text;
  v_due_date date;
begin
  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Data peminjaman tidak ditemukan.';
  end if;
  if v_loan.status <> 'disetujui' then
    raise exception 'Serah-terima hanya dapat dicatat untuk status disetujui (status saat ini: %).', v_loan.status;
  end if;

  select * into v_settings from public.settings where id = 1;
  v_tz := coalesce(nullif(trim(v_settings.timezone), ''), 'Asia/Makassar');
  v_due_date := (p_handover_at at time zone v_tz)::date + 7;

  update public.loans
  set
    status = 'dipinjam',
    handed_over_at = p_handover_at,
    handed_over_by = p_admin_id,
    due_date = v_due_date,
    admin_note = coalesce(nullif(trim(p_note), ''), admin_note)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, event_type, from_status, to_status, actor_admin_id, note)
  values (
    v_loan.id,
    'handed_over',
    'disetujui',
    'dipinjam',
    p_admin_id,
    coalesce(nullif(trim(p_note), ''), 'Buku diserahkan kepada peminjam. Jatuh tempo: ' || v_due_date::text)
  );

  insert into public.activity_logs (actor_admin_id, action, entity_type, entity_id, details, note)
  values (
    p_admin_id,
    'handover_loan',
    'loans',
    v_loan.id,
    jsonb_build_object('due_date', v_due_date, 'timezone', v_tz),
    p_note
  );

  return v_loan;
end;
$$;

-- 6. Catat pengembalian & kondisi buku (dipinjam -> dikembalikan / hilang)
create or replace function public.return_loan_tx(
  p_loan_id uuid,
  p_admin_id uuid,
  p_condition public.book_condition,
  p_returned_at timestamptz default now(),
  p_note text default null
)
returns public.loans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loan public.loans;
  v_book public.books;
  v_next_status public.loan_status;
  v_actual_return timestamptz;
begin
  if p_condition in ('perlu_pemeriksaan', 'rusak', 'hilang') and (p_note is null or length(trim(p_note)) < 3) then
    raise exception 'Catatan tindak lanjut wajib diisi untuk kondisi perlu pemeriksaan, rusak, atau hilang.';
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Data peminjaman tidak ditemukan.';
  end if;
  if v_loan.status <> 'dipinjam' then
    raise exception 'Pengembalian hanya dapat dicatat untuk status dipinjam (status saat ini: %).', v_loan.status;
  end if;

  select * into v_book from public.books where id = v_loan.book_id for update;

  if p_condition = 'baik' then
    if v_book.available_stock + 1 > v_book.total_stock then
      raise exception 'Inkonsistensi stok terdeteksi saat menambah available_stock.';
    end if;
    update public.books set available_stock = available_stock + 1 where id = v_book.id;
    v_next_status := 'dikembalikan';
    v_actual_return := p_returned_at;
  elsif p_condition in ('perlu_pemeriksaan', 'rusak') then
    -- Diterima kembali, tetapi stok tersedia TIDAK otomatis ditambah sampai dinyatakan layak oleh admin
    v_next_status := 'dikembalikan';
    v_actual_return := p_returned_at;
  else
    -- Hilang: jangan dicatat sebagai dikembalikan; tandai 'hilang' & perlu tindak lanjut
    v_next_status := 'hilang';
    v_actual_return := null;
  end if;

  update public.loans
  set
    status = v_next_status,
    return_condition = p_condition,
    returned_at = v_actual_return,
    returned_by = case when p_condition = 'hilang' then null else p_admin_id end,
    admin_note = coalesce(nullif(trim(p_note), ''), admin_note)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, event_type, from_status, to_status, actor_admin_id, note)
  values (
    v_loan.id,
    case when p_condition = 'hilang' then 'book_lost_reported' else 'returned' end,
    'dipinjam',
    v_next_status,
    p_admin_id,
    coalesce(nullif(trim(p_note), ''), 'Pengembalian dicatat dengan kondisi: ' || p_condition::text)
  );

  insert into public.activity_logs (actor_admin_id, action, entity_type, entity_id, details, note)
  values (
    p_admin_id,
    case when p_condition = 'hilang' then 'report_lost_loan' else 'return_loan' end,
    'loans',
    v_loan.id,
    jsonb_build_object('return_condition', p_condition, 'next_status', v_next_status),
    p_note
  );

  return v_loan;
end;
$$;

-- Batasi eksekusi RPC mutasi hanya untuk service_role (server API)
revoke execute on function public.approve_loan_tx(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.approve_loan_tx(uuid, uuid, text) to service_role;

revoke execute on function public.reject_loan_tx(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.reject_loan_tx(uuid, uuid, text) to service_role;

revoke execute on function public.cancel_loan_tx(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.cancel_loan_tx(uuid, uuid, text) to service_role;

revoke execute on function public.handover_loan_tx(uuid, uuid, timestamptz, text) from public, anon, authenticated;
grant execute on function public.handover_loan_tx(uuid, uuid, timestamptz, text) to service_role;

revoke execute on function public.return_loan_tx(uuid, uuid, public.book_condition, timestamptz, text) from public, anon, authenticated;
grant execute on function public.return_loan_tx(uuid, uuid, public.book_condition, timestamptz, text) to service_role;

-- 7. Storage bucket opsional untuk sampul buku
insert into storage.buckets (id, name, public)
values ('book-covers', 'book-covers', true)
on conflict (id) do nothing;

drop policy if exists "Public read book covers" on storage.objects;
create policy "Public read book covers"
  on storage.objects for select using (bucket_id = 'book-covers');

drop policy if exists "Active admins upload book covers" on storage.objects;
create policy "Active admins upload book covers"
  on storage.objects for insert with check (bucket_id = 'book-covers' and public.is_active_admin());

drop policy if exists "Active admins update book covers" on storage.objects;
create policy "Active admins update book covers"
  on storage.objects for update using (bucket_id = 'book-covers' and public.is_active_admin());

drop policy if exists "Active admins delete book covers" on storage.objects;
create policy "Active admins delete book covers"
  on storage.objects for delete using (bucket_id = 'book-covers' and public.is_active_admin());
