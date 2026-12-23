# Panduan Setup Lapak Baca — Bale Literasi (MVP)

Dokumen ini menjelaskan langkah penyiapan **Supabase**, **Google Form & Apps Script**, **variabel lingkungan**, dan **deployment Vercel** tanpa menyertakan kredensial asli.

---

## 1. Setup Supabase (PostgreSQL, Auth, Storage)

1. Buat proyek baru di [Supabase](https://supabase.com) (pilih region terdekat, misalnya Singapore `ap-southeast-1`).
2. Buka **SQL Editor** dan jalankan migrasi aktif berikut secara berurutan:
   - `supabase/migrations/20261223163848_create_test_todos.sql` untuk uji koneksi (lewati jika sudah dijalankan).
   - `supabase/migrations/20261224000001_core_schema.sql`
   - `supabase/migrations/20261224000002_constraints_indexes.sql`
   - `supabase/migrations/20261224000003_rls_and_seed.sql` (termasuk data buku contoh).
   - `supabase/migrations/20261224000004_rpc_and_storage.sql`

   Jangan jalankan skrip dari `supabase/legacy/` pada skema aktif. Jika database sudah menggunakan skema lama, buat cadangan dan siapkan migrasi data sebelum melanjutkan.
3. Buat **3 akun admin** di **Authentication → Users → Add User** (email & password masing-masing untuk ketiga pengurus).
4. Salin `User UID` masing-masing lalu daftarkan ke tabel `admin_profiles` via SQL Editor:

```sql
insert into public.admin_profiles (id, full_name, is_active)
values
  ('UUID_ADMIN_1', 'Nama Admin 1', true),
  ('UUID_ADMIN_2', 'Nama Admin 2', true),
  ('UUID_ADMIN_3', 'Nama Admin 3', true);
```

5. Catat dari **Project Settings → API**:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Secret Key (`sb_secret_…`) atau `service_role` legacy yang masih valid → `SUPABASE_SERVICE_ROLE_KEY` *(khusus server, jangan beri prefix `NEXT_PUBLIC_`)*.

   **Jika kunci pernah terunggah ke Git:** buat pengganti, perbarui `.env.local` dan environment deployment, lalu nonaktifkan kunci lama di Supabase. Untuk kunci JWT legacy, ikuti prosedur Supabase untuk menonaktifkan kunci legacy atau merotasi JWT secret; koordinasikan dampaknya terhadap kunci `anon` legacy dan sesi. Beralih ke kunci baru saja tidak otomatis menonaktifkan kunci lama.

---

## 2. Setup Google Form, Sheet, dan Apps Script

1. Buat Google Form di akun resmi komunitas Bale Literasi dan aktifkan **2FA** pada akun Google tersebut; batasi akses Sheet hanya ke pengurus berwenang.
2. Tambahkan pertanyaan berikut pada Google Form (persis dengan pemetaan di `form-submit.gs`):
   - `Kode Pengajuan` *(Jawaban singkat, Wajib)*
   - `Judul Buku` *(Jawaban singkat, Wajib)*
   - `Nama Lengkap` *(Jawaban singkat, Wajib)*
   - `Nomor HP` *(Jawaban singkat, Wajib)*
   - `Alamat Rumah/Kos` *(Paragraf, Wajib)*
   - `Tanggal Rencana Kembali` *(Tanggal, Opsional)*
3. Cantumkan pemberitahuan privasi di deskripsi Google Form bahwa data hanya digunakan untuk verifikasi dan peminjaman buku Bale Literasi, serta cantumkan masa simpan data setelah disepakati.
4. *(Opsional untuk prefill)*: Di Google Form pilih **Dapatkan link yang sudah diisi sebelumnya** untuk mengambil ID `entry.xxxxxxxxx` bagi `Kode Pengajuan` dan `Judul Buku`, lalu masukkan ke halaman `/admin/pengaturan`.
5. Hubungkan Google Form ke Google Sheet respons.
6. Di editor Google Form (menu **⋮ → Script editor**), salin isi [`integrations/google-apps-script/form-submit.gs`](../integrations/google-apps-script/form-submit.gs).
7. Buka **Project Settings → Script Properties**, tambahkan:
   - `WEBHOOK_URL` = `https://domain-vercel-anda.vercel.app/api/webhook/form`
   - `WEBHOOK_SECRET` = string acak panjang yang sama persis dengan `WEBHOOK_SECRET` di server Next.js.
8. Buka menu **Triggers → Add Trigger**:
   - Choose function: `onFormSubmit`
   - Event source: `From form`
   - Event type: `On form submit`
9. Masukkan URL Google Form di halaman `/admin/pengaturan`. Simpan Google Sheet respons dengan akses terbatas.
10. Kirim satu respons dummy yang memakai kode pengajuan uji. Periksa bahwa respons diproses dan pengajuan muncul di panel admin.

---

## 3. Setup Environment Variables & Deploy ke Vercel

1. Salin `.env.example` menjadi `.env.local` untuk pengembangan lokal, dan isi semua variabel berikut di **Vercel → Project Settings → Environment Variables**:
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

- **Verifikasi sebelum peluncuran:** Health check hanya membuktikan koneksi baca publik. Uji login admin, unggah sampul lewat Storage, dan kirim respons dummy lewat trigger Google Forms pada lingkungan uji sebelum menerima data peminjam.
- **Rate limiter in-memory:** `lib/rate-limit.ts` memakai memori per proses server; pada fungsi serverless Vercel yang berskala paralel, disarankan menambah rate limiting di tingkat Vercel WAF atau Redis/Upstash jika diperlukan.
- **Penandaan terlambat:** Tidak ada background cron yang berjalan diam-diam; penandaan status `terlambat` dilakukan melalui tombol **Periksa & Tandai Terlambat** di dasbor `/admin` serta evaluasi real-time berbasis zona waktu `Asia/Makassar` (WITA) dan `settings.jam_selesai`.
- **Keputusan kebijakan yang masih terbuka:** Batas waktu pembatalan reservasi, penanganan tanggal jatuh tempo saat kegiatan libur, lama masa simpan data pribadi, dan kebijakan pengajuan ganda disengaja dibiarkan sebagai placeholder konfigurasi dengan status `TODO` sampai Bale Literasi menyepakatinya.
