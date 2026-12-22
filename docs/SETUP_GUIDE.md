# Panduan Setup Lapak Baca — Bale Literasi (MVP)

Dokumen ini menjelaskan langkah penyiapan **Supabase**, **Google Form & Apps Script**, **variabel lingkungan**, dan **deployment Vercel** tanpa menyertakan kredensial asli.

---

## 1. Setup Supabase (PostgreSQL, Auth, Storage)

1. Buat proyek baru di [Supabase](https://supabase.com) (pilih region terdekat, misalnya Singapore `ap-southeast-1`).
2. Buka **SQL Editor** dan jalankan ketiga berkas migrasi berikut secara berurutan:
   - `supabase/migrations/0001_initial_schema.sql` (tabel `admin_profiles`, `books`, `settings`, `borrow_codes`, `form_submissions`, `loans`, `loan_events`, `activity_logs`, constraint stok, index, RLS, dan bucket `book-covers`)
   - `supabase/migrations/0002_rpc_transactions.sql` (fungsi transaksi atomik dengan `SELECT ... FOR UPDATE` untuk persetujuan, penolakan, pembatalan, serah-terima, pengembalian, pemeriksaan buku, dan penandaan terlambat)
   - `supabase/migrations/0003_seed_sample_data.sql` *(opsional)* untuk mengisi 8 data buku contoh awal.
3. Buat **3 akun admin** di **Authentication → Users → Add User** (email & password masing-masing untuk ketiga pengurus).
4. Salin `User UID` masing-masing lalu daftarkan ke tabel `admin_profiles` via SQL Editor:

```sql
insert into public.admin_profiles (auth_user_id, nama, email, peran, is_active)
values
  ('UUID_ADMIN_1', 'Nama Admin 1', 'admin1@contoh.org', 'koordinator', true),
  ('UUID_ADMIN_2', 'Nama Admin 2', 'admin2@contoh.org', 'admin', true),
  ('UUID_ADMIN_3', 'Nama Admin 3', 'admin3@contoh.org', 'admin', true);
```

5. Catat dari **Project Settings → API**:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` *(khusus server, jangan pernah diberi prefix `NEXT_PUBLIC_`)*

---

## 2. Setup Google Form, Sheet, dan Apps Script

1. Buat Google Form di akun resmi komunitas Bale Literasi dan aktifkan **2FA** pada akun Google tersebut; batasi akses Sheet hanya ke pengurus berwenang.
2. Tambahkan pertanyaan berikut pada Google Form (persis dengan pemetaan di `apps-script/Code.gs`):
   - `Kode Pengajuan` *(Jawaban singkat, Wajib)*
   - `Judul Buku` *(Jawaban singkat, Wajib)*
   - `Nama Lengkap` *(Jawaban singkat, Wajib)*
   - `Nomor HP` *(Jawaban singkat, Wajib)*
   - `Alamat Rumah/Kos` *(Paragraf, Wajib)*
   - `Tanggal Rencana Kembali` *(Tanggal, Opsional)*
3. Cantumkan pemberitahuan privasi di deskripsi Google Form bahwa data hanya digunakan untuk verifikasi dan peminjaman buku Bale Literasi, serta cantumkan masa simpan data setelah disepakati.
4. *(Opsional untuk prefill)*: Di Google Form pilih **Dapatkan link yang sudah diisi sebelumnya** untuk mengambil ID `entry.xxxxxxxxx` bagi `Kode Pengajuan` dan `Judul Buku`, lalu masukkan ke halaman `/admin/pengaturan`.
5. Hubungkan Google Form ke Google Sheet respons.
6. Di editor Google Form (menu **⋮ → Script editor**), salin seluruh isi berkas `apps-script/Code.gs`.
7. Buka **Project Settings → Script Properties**, tambahkan:
   - `WEBHOOK_URL` = `https://domain-vercel-anda.vercel.app/api/webhook/form`
   - `WEBHOOK_SECRET` = string acak panjang yang sama persis dengan `WEBHOOK_SECRET` di server Next.js.
8. Buka menu **Triggers → Add Trigger**:
   - Choose function: `onFormSubmit`
   - Event source: `From form`
   - Event type: `On form submit`
9. Masukkan URL Google Form dan URL Google Sheet di halaman `/admin/pengaturan`.

---

## 3. Setup Environment Variables & Deploy ke Vercel

1. Salin `.env.example` menjadi `.env.local` untuk pengembangan lokal, dan isi semua variabel berikut di **Vercel → Project Settings → Environment Variables**:
   - `APP_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `WEBHOOK_SECRET` *(buat dengan `openssl rand -hex 32`)*
2. Deploy repositori ke Vercel (`Framework Preset: Next.js`, build command `npm run build`).
3. Setelah deploy, masuk ke `/admin/login` menggunakan salah satu dari 3 akun admin, lalu buka `/admin/pengaturan` untuk:
   - Mengonfirmasi jam selesai kegiatan (`konfirmasi_jam_selesai`)
   - Mengisi kontak resmi komunitas dan tautan Google Form/Sheet
   - Menyepakati dan mencatat 4 keputusan operasional terbuka (batas pembatalan reservasi, penanganan libur, masa simpan data pribadi, kebijakan beberapa pengajuan menunggu).

---

## 4. Prosedur Backup & Ekspor Data

- Gunakan tombol **Ekspor CSV** di halaman `/admin/peminjaman` secara berkala (misalnya setiap selesai kegiatan akhir pekan) untuk menyimpan salinan data peminjaman.
- Aktifkan backup harian Supabase atau lakukan ekspor skema/data PostgreSQL secara berkala, dan uji proses pemulihan sebelum memakai data warga yang sebenarnya.

---

## 5. Asumsi & Bagian yang Belum Dapat Diverifikasi

- **Belum terhubung ke instance Supabase & Google Workspace langsung:** Migrasi SQL (`0001`–`0003`), fungsi RPC PostgreSQL, Storage upload, autentikasi 3 akun admin, dan pengiriman webhook dari Google Apps Script belum dijalankan terhadap proyek Supabase/Google Form live sehingga perlu diuji langsung pada tahap setup sebelum peluncuran.
- **Rate limiter in-memory:** `lib/rate-limit.ts` memakai memori per proses server; pada fungsi serverless Vercel yang berskala paralel, disarankan menambah rate limiting di tingkat Vercel WAF atau Redis/Upstash jika diperlukan.
- **Penandaan terlambat:** Tidak ada background cron yang berjalan diam-diam; penandaan status `terlambat` dilakukan melalui tombol **Periksa & Tandai Terlambat** di dasbor `/admin` serta evaluasi real-time berbasis zona waktu `Asia/Makassar` (WITA) dan `settings.jam_selesai`.
- **Keputusan kebijakan yang masih terbuka:** Batas waktu pembatalan reservasi, penanganan tanggal jatuh tempo saat kegiatan libur, lama masa simpan data pribadi, dan kebijakan pengajuan ganda disengaja dibiarkan sebagai placeholder konfigurasi dengan status `TODO` sampai Bale Literasi menyepakatinya.
