-- Migration 005: Riwayat peminjaman, log aktivitas, RLS, & Fungsi Transaksi Atomik (RPC)

-- Tabel loan_events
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

-- Tabel activity_logs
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

alter table public.loan_events enable row level security;
alter table public.activity_logs enable row level security;

create policy "Active admins can manage loan events"
  on public.loan_events for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "Active admins can manage activity logs"
  on public.activity_logs for all
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- =============================================================================
-- FUNGSI TRANSAKSI ATOMIK & LOCKING (PostgreSQL RPC)
-- =============================================================================

-- 0. Fungsi baca pengaturan publik yang aman (tanpa data internal admin / sheet URL)
create or replace function public.get_public_settings()
returns table (
  nama_komunitas text,
  alamat_komunitas text,
  kontak_publik text,
  hari_kegiatan text[],
  jam_mulai text,
  jam_selesai text,
  konfirmasi_jam_selesai boolean,
  google_form_url text,
  prefill_kode_entry text,
  prefill_buku_entry text,
  privasi_ringkas text,
  masa_simpan_data_note text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.nama_komunitas,
    s.alamat_komunitas,
    s.kontak_publik,
    s.hari_kegiatan,
    s.jam_mulai,
    s.jam_selesai,
    s.konfirmasi_jam_selesai,
    s.google_form_url,
    s.prefill_kode_entry,
    s.prefill_buku_entry,
    s.privasi_ringkas,
    s.masa_simpan_data_note
  from public.settings s
  where s.id = 1;
$$;

-- 1. Persetujuan peminjaman (menunggu_verifikasi -> disetujui)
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
  v_active_count integer;
begin
  select * into v_loan
  from public.loans
  where id = p_loan_id
  for update;

  if not found then
    raise exception 'Pengajuan peminjaman tidak ditemukan.';
  end if;

  if v_loan.status <> 'menunggu_verifikasi' then
    raise exception 'Hanya pengajuan berstatus menunggu_verifikasi yang dapat disetujui (status saat ini: %).', v_loan.status;
  end if;

  select * into v_book
  from public.books
  where id = v_loan.book_id
  for update;

  if not found then
    raise exception 'Buku terkait tidak ditemukan.';
  end if;

  if v_book.status <> 'tersedia' then
    raise exception 'Buku saat ini berstatus "%" sehingga belum dapat dipinjam.', v_book.status;
  end if;

  if v_book.stok_tersedia < 1 then
    raise exception 'Stok tersedia buku "%" sudah habis (0).', v_book.judul;
  end if;

  select count(*) into v_active_count
  from public.loans
  where no_hp_normal = v_loan.no_hp_normal
    and status in ('disetujui', 'dipinjam', 'terlambat')
    and id <> v_loan.id;

  if v_active_count > 0 then
    raise exception 'Nomor HP % masih memiliki reservasi atau peminjaman aktif.', v_loan.no_hp_normal;
  end if;

  update public.books
  set stok_tersedia = stok_tersedia - 1
  where id = v_book.id;

  update public.loans
  set
    status = 'disetujui',
    approved_by = p_admin_id,
    catatan_admin = coalesce(nullif(trim(p_note), ''), catatan_admin)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, jenis_peristiwa, admin_id, keterangan, metadata)
  values (
    v_loan.id,
    'approved_reserved',
    p_admin_id,
    coalesce(nullif(trim(p_note), ''), 'Pengajuan disetujui dan 1 stok buku direservasi.'),
    jsonb_build_object('book_id', v_book.id, 'stok_tersedia_setelah', v_book.stok_tersedia - 1)
  );

  insert into public.activity_logs (admin_id, aksi, entitas, entitas_id, detail)
  values (
    p_admin_id,
    'approve_loan',
    'loans',
    v_loan.id::text,
    jsonb_build_object('kode_pengajuan', v_loan.kode_pengajuan, 'book_id', v_book.id)
  );

  return v_loan;
end;
$$;

-- 2. Tolak pengajuan (menunggu_verifikasi -> ditolak)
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

  select * into v_loan
  from public.loans
  where id = p_loan_id
  for update;

  if not found then
    raise exception 'Pengajuan tidak ditemukan.';
  end if;

  if v_loan.status <> 'menunggu_verifikasi' then
    raise exception 'Hanya pengajuan menunggu_verifikasi yang dapat ditolak.';
  end if;

  update public.loans
  set
    status = 'ditolak',
    catatan_admin = trim(p_reason)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, jenis_peristiwa, admin_id, keterangan)
  values (v_loan.id, 'rejected', p_admin_id, trim(p_reason));

  insert into public.activity_logs (admin_id, aksi, entitas, entitas_id, detail)
  values (
    p_admin_id,
    'reject_loan',
    'loans',
    v_loan.id::text,
    jsonb_build_object('alasan', trim(p_reason))
  );

  return v_loan;
end;
$$;

-- 3. Batalkan reservasi / pinjaman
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
  v_restore_stock boolean := false;
begin
  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'Alasan pembatalan wajib diisi minimal 3 karakter.';
  end if;

  select * into v_loan
  from public.loans
  where id = p_loan_id
  for update;

  if not found then
    raise exception 'Data peminjaman tidak ditemukan.';
  end if;

  if v_loan.status not in ('menunggu_verifikasi', 'disetujui') then
    raise exception 'Pembatalan hanya dapat dilakukan untuk status menunggu_verifikasi atau disetujui (status saat ini: %).', v_loan.status;
  end if;

  if v_loan.status = 'disetujui' then
    v_restore_stock := true;
    select * into v_book
    from public.books
    where id = v_loan.book_id
    for update;

    if v_book.stok_tersedia + 1 + v_book.stok_perbaikan > v_book.stok_total then
      raise exception 'Inkonsistensi stok terdeteksi saat mengembalikan stok reservasi.';
    end if;

    update public.books
    set stok_tersedia = stok_tersedia + 1
    where id = v_book.id;
  end if;

  update public.loans
  set
    status = 'dibatalkan',
    catatan_admin = trim(p_reason)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, jenis_peristiwa, admin_id, keterangan, metadata)
  values (
    v_loan.id,
    'cancelled',
    p_admin_id,
    trim(p_reason),
    jsonb_build_object('stok_dikembalikan', v_restore_stock)
  );

  insert into public.activity_logs (admin_id, aksi, entitas, entitas_id, detail)
  values (
    p_admin_id,
    'cancel_loan',
    'loans',
    v_loan.id::text,
    jsonb_build_object('alasan', trim(p_reason), 'stok_dikembalikan', v_restore_stock)
  );

  return v_loan;
end;
$$;

-- 4. Catat Serah-Terima (disetujui -> dipinjam)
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
  v_handover_date_wita date;
  v_due_date date;
begin
  select * into v_loan
  from public.loans
  where id = p_loan_id
  for update;

  if not found then
    raise exception 'Data peminjaman tidak ditemukan.';
  end if;

  if v_loan.status <> 'disetujui' then
    raise exception 'Serah-terima hanya dapat dicatat untuk peminjaman berstatus disetujui (status saat ini: %).', v_loan.status;
  end if;

  v_handover_date_wita := (p_handover_at at time zone 'Asia/Makassar')::date;
  v_due_date := v_handover_date_wita + 7;

  update public.loans
  set
    status = 'dipinjam',
    tanggal_serah_terima = p_handover_at,
    tanggal_jatuh_tempo = v_due_date,
    handed_over_by = p_admin_id,
    catatan_admin = coalesce(nullif(trim(p_note), ''), catatan_admin)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, jenis_peristiwa, admin_id, keterangan, metadata)
  values (
    v_loan.id,
    'handed_over',
    p_admin_id,
    coalesce(nullif(trim(p_note), ''), 'Buku diserahkan kepada peminjam saat kegiatan.'),
    jsonb_build_object(
      'tanggal_serah_terima_wita', v_handover_date_wita,
      'tanggal_jatuh_tempo', v_due_date
    )
  );

  insert into public.activity_logs (admin_id, aksi, entitas, entitas_id, detail)
  values (
    p_admin_id,
    'handover_loan',
    'loans',
    v_loan.id::text,
    jsonb_build_object('tanggal_jatuh_tempo', v_due_date)
  );

  return v_loan;
end;
$$;

-- 5. Catat Pengembalian & Kondisi Buku
create or replace function public.return_loan_tx(
  p_loan_id uuid,
  p_admin_id uuid,
  p_condition text,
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
  v_new_loan_status text;
begin
  if p_condition not in ('baik', 'perlu_pemeriksaan', 'hilang') then
    raise exception 'Kondisi buku tidak valid. Pilih: baik, perlu_pemeriksaan, atau hilang.';
  end if;

  if p_condition in ('perlu_pemeriksaan', 'hilang') and (p_note is null or length(trim(p_note)) < 3) then
    raise exception 'Catatan tindak lanjut wajib diisi untuk kondisi perlu pemeriksaan atau hilang.';
  end if;

  select * into v_loan
  from public.loans
  where id = p_loan_id
  for update;

  if not found then
    raise exception 'Data peminjaman tidak ditemukan.';
  end if;

  if v_loan.status not in ('dipinjam', 'terlambat') then
    raise exception 'Pengembalian hanya dapat dicatat untuk status dipinjam atau terlambat (status saat ini: %).', v_loan.status;
  end if;

  select * into v_book
  from public.books
  where id = v_loan.book_id
  for update;

  if p_condition = 'baik' then
    update public.books
    set stok_tersedia = stok_tersedia + 1
    where id = v_book.id;
    v_new_loan_status := 'dikembalikan';

  elsif p_condition = 'perlu_pemeriksaan' then
    update public.books
    set
      stok_perbaikan = stok_perbaikan + 1,
      status = case when stok_tersedia = 0 then 'dalam_perbaikan' else status end
    where id = v_book.id;
    v_new_loan_status := 'dikembalikan';

  else
    update public.books
    set
      stok_total = greatest(0, stok_total - 1),
      status = case when stok_total - 1 <= 0 then 'nonaktif' else status end
    where id = v_book.id;
    v_new_loan_status := 'dibatalkan';
  end if;

  update public.loans
  set
    status = v_new_loan_status,
    kondisi_kembali = p_condition,
    tanggal_kembali_aktual = p_returned_at,
    returned_to = p_admin_id,
    catatan_admin = coalesce(nullif(trim(p_note), ''), catatan_admin)
  where id = v_loan.id
  returning * into v_loan;

  insert into public.loan_events (loan_id, jenis_peristiwa, admin_id, keterangan, metadata)
  values (
    v_loan.id,
    case when p_condition = 'hilang' then 'book_lost_closed' else 'returned' end,
    p_admin_id,
    coalesce(nullif(trim(p_note), ''), 'Pengembalian dicatat dengan kondisi: ' || p_condition),
    jsonb_build_object('kondisi', p_condition, 'status_akhir', v_new_loan_status)
  );

  insert into public.activity_logs (admin_id, aksi, entitas, entitas_id, detail)
  values (
    p_admin_id,
    'return_loan',
    'loans',
    v_loan.id::text,
    jsonb_build_object('kondisi', p_condition, 'status_akhir', v_new_loan_status)
  );

  return v_loan;
end;
$$;

-- 6. Selesaikan pemeriksaan buku rusak ringan
create or replace function public.resolve_book_inspection_tx(
  p_book_id uuid,
  p_admin_id uuid,
  p_outcome text,
  p_note text default null
)
returns public.books
language plpgsql
security definer
set search_path = public
as $$
declare
  v_book public.books;
begin
  if p_outcome not in ('layak', 'tidak_layak') then
    raise exception 'Hasil pemeriksaan harus "layak" atau "tidak_layak".';
  end if;

  select * into v_book
  from public.books
  where id = p_book_id
  for update;

  if not found then
    raise exception 'Buku tidak ditemukan.';
  end if;

  if v_book.stok_perbaikan < 1 then
    raise exception 'Tidak ada eksemplar buku yang sedang menunggu pemeriksaan.';
  end if;

  if p_outcome = 'layak' then
    update public.books
    set
      stok_perbaikan = stok_perbaikan - 1,
      stok_tersedia = stok_tersedia + 1,
      status = case when status = 'dalam_perbaikan' then 'tersedia' else status end
    where id = v_book.id
    returning * into v_book;
  else
    update public.books
    set
      stok_perbaikan = stok_perbaikan - 1,
      stok_total = greatest(0, stok_total - 1),
      status = case when stok_total - 1 <= 0 then 'nonaktif' else status end
    where id = v_book.id
    returning * into v_book;
  end if;

  insert into public.activity_logs (admin_id, aksi, entitas, entitas_id, detail)
  values (
    p_admin_id,
    'resolve_inspection',
    'books',
    v_book.id::text,
    jsonb_build_object('outcome', p_outcome, 'note', p_note)
  );

  return v_book;
end;
$$;

-- 7. Tandai terlambat sesuai tanggal & jam selesai kegiatan WITA yang dikonfigurasi
create or replace function public.mark_overdue_loans_tx(
  p_admin_id uuid
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.settings;
  v_now_wita timestamp;
  v_today_wita date;
  v_time_wita time;
  v_end_time time;
  v_loan record;
  v_count integer := 0;
begin
  select * into v_settings from public.settings where id = 1;

  v_now_wita := now() at time zone 'Asia/Makassar';
  v_today_wita := v_now_wita::date;
  v_time_wita := v_now_wita::time;
  v_end_time := v_settings.jam_selesai::time;

  for v_loan in
    select *
    from public.loans
    where status = 'dipinjam'
      and tanggal_jatuh_tempo is not null
      and (
        tanggal_jatuh_tempo < v_today_wita
        or (tanggal_jatuh_tempo = v_today_wita and v_time_wita > v_end_time)
      )
    for update
  loop
    update public.loans
    set status = 'terlambat'
    where id = v_loan.id;

    insert into public.loan_events (loan_id, jenis_peristiwa, admin_id, keterangan, metadata)
    values (
      v_loan.id,
      'marked_overdue',
      p_admin_id,
      format('Ditandai terlambat setelah batas kegiatan %s WITA pada %s.', v_settings.jam_selesai, v_loan.tanggal_jatuh_tempo),
      jsonb_build_object('jam_selesai', v_settings.jam_selesai, 'konfirmasi_jam_selesai', v_settings.konfirmasi_jam_selesai)
    );

    v_count := v_count + 1;
  end loop;

  if v_count > 0 then
    insert into public.activity_logs (admin_id, aksi, entitas, entitas_id, detail)
    values (
      p_admin_id,
      'mark_overdue_batch',
      'loans',
      null,
      jsonb_build_object('jumlah_terlambat', v_count, 'jam_selesai', v_settings.jam_selesai)
    );
  end if;

  return v_count;
end;
$$;
