# Lapak Baca — Bale Literasi

Backend dan kerangka aplikasi web untuk sistem peminjaman buku komunitas **Bale Literasi** — program **Lapak Baca**.

- **Lokasi kegiatan:** Panggung Penghormatan, Desa Anjani, Kecamatan Suralaga, Kabupaten Lombok Timur, Provinsi Nusa Tenggara Barat, Indonesia, Kode pos 83652
- **Jadwal normal:** Sabtu dan Minggu, sekitar pukul 16.00–18.00 WITA *(disimpan di tabel `settings`, tidak ditanam permanen di kode)*
- **Zona waktu sistem:** `Asia/Makassar` (WITA)

> **Metode Pengembangan:** SDLC Prototype (*evolutionary prototype*). Sistem dibangun bertahap agar tiap tahap dapat diuji dan dievaluasi bersama pengelola menggunakan data contoh terlebih dahulu sebelum memakai data peminjam nyata.
> **Catatan UI:** Antarmuka yang sudah tersedia saat ini dapat digunakan sebagai sarana uji/pratinjau sementara dan belum merupakan desain final operasional backend.

---

## Status Tahapan Pengerjaan

- **[Selesai] Koneksi Dasar Supabase Live:** Terhubung ke proyek `xyjmhfsosmurcfawnpcq` dengan tabel uji `todos` (`supabase/migrations/20261223163848_create_test_todos.sql`) dan endpoint `/api/health/todos` aktif (HTTP 200).
- **[Selesai] Struktur Modular, Adapter & Migrasi 1–4:** Migrasi SQL selaras (`20261224000001`–`20261224000004`), `lib/supabase/schema-adapter.ts`, modul tipe (`types/`), utilitas (`lib/utils/`), validasi Zod (`lib/validation/`), layanan server (`lib/server/`), dan `.env.example`.
- **[Selesai] Endpoint Backend & Halaman Admin:** `/api/books`, `/api/books/[slug]`, `/api/request-codes`, `/api/webhook/google-form`, `/api/admin/dashboard`, `/api/admin/form-submissions`, `/api/admin/form-submissions/[id]/reprocess`, serta rute/halaman admin buku, peminjaman, dan pengaturan.
- **[Selesai] Integrasi Google Apps Script:** `integrations/google-apps-script/form-submit.gs` memakai `LockService`, `FormResponse.getId()`, dan `PropertiesService`.
- **[Selesai] Pengujian Unit Lokal & Build:** Pengujian otomatis normalisasi nomor HP, jatuh tempo & keterlambatan WITA, transisi stok/pengembalian/hilang, serta validasi payload Google Form di folder `tests/`, bersama pemeriksaan `tsc`, `next build`, dan `eslint`.
- **[Menunggu Live Setup] Eksekusi Migrasi 1–4 & Secret Key:** Menjalankan `20261224000001`–`20261224000004` di Supabase SQL Editor (atau CLI yang sudah login), mengisi `SUPABASE_SERVICE_ROLE_KEY` & `WEBHOOK_SECRET` di `.env.local`, dan uji end-to-end Google Form / Vercel.

---

## Versi Paket Utama & Catatan Biaya

Versi berikut diambil langsung dari `package.json` saat ini:

| Paket | Versi | Peran |
| :--- | :--- | :--- |
| `next` | `^16.5.3` | Framework App Router & HTTP API Routes |
| `react` / `react-dom` | `^19.2.1` | Runtime komponen React |
| `typescript` | `5.9.3` | Pengetikan statis |
| `@supabase/supabase-js` | `^2.121.0` | Client PostgreSQL, Auth, Storage, & RPC |
| `@supabase/ssr` | `^0.12.7` | Manajemen sesi cookie SSR Supabase Auth |
| `zod` | `^4.6.7` | Validasi input server-side |
| `tailwindcss` | `4.3.5` | Styling utilitas untuk antarmuka uji |
| `eslint` / `eslint-config-next` | `9.39.1` / `16.5.3` | Pemeriksaan kualitas kode |

**Target Biaya Operasional Awal:**
Target awal adalah **Rp0** dengan memanfaatkan paket gratis (Supabase, Vercel, Google Form/Sheet/Apps Script). Namun, **tidak ada jaminan biaya akan selalu Rp0** — kuota, batas penyimpanan, *inactivity pause*, kebijakan transfer data, dan ketentuan layanan masing-masing penyedia perlu diperiksa kembali sebelum implementasi operasional.

---

## Struktur Folder Final (Evolusioner)

Struktur acuan backend diselaraskan secara bertahap dengan struktur aplikasi yang sudah ada agar halaman publik dan dasbor yang telah berjalan tetap berfungsi:

```text
lapak-baca/
├── app/
│   ├── api/
│   │   ├── books/                        # [Tahap 2] GET daftar & detail buku publik
│   │   ├── request-codes/                # [Tahap 2] POST buat & GET cek kode pengajuan
│   │   ├── borrow-code/                  # [Eksisting] Endpoint lama (akan diselaraskan di Tahap 2)
│   │   ├── webhook/
│   │   │   ├── google-form/              # [Tahap 3] Penerima webhook Google Apps Script
│   │   │   └── form/                     # [Eksisting] Endpoint lama (akan diselaraskan di Tahap 3)
│   │   └── admin/
│   │       ├── dashboard/                # [Tahap 5] Ringkasan & pengingat dasbor
│   │       ├── books/                    # CRUD & arsip buku tanpa hapus riwayat
│   │       ├── loans/                    # Verifikasi, setujui, tolak, batal, serah-terima, kembali
│   │       ├── form-submissions/         # [Tahap 3] Daftar & proses ulang respons form
│   │       ├── submissions/              # [Eksisting] Endpoint lama (akan diselaraskan di Tahap 3)
│   │       └── settings/                 # Baca & perbarui pengaturan operasional
├── lib/
│   ├── server/                           # [Tahap 2–5] auth, books, request-codes, form-submissions,
│   │                                     #             loans, dashboard, settings
│   ├── supabase/                         # server.ts, admin.ts (service_role), client.ts
│   ├── validation/                       # [Tahap 2–4] book-schema, loan-schema, form-schema
│   └── utils/                            # [Tahap 2–5] date.ts (WITA), phone.ts (normalisasi HP)
├── types/
│   ├── book.ts                           # [Tahap 1] Tipe Book, PublicBook, RequestCodeRecord
│   ├── loan.ts                           # [Tahap 1] Tipe Loan (8 status incl. hilang), LoanEvent
│   ├── form-submission.ts                # [Tahap 1] Tipe FormSubmission (incl. kode_kedaluwarsa)
│   └── database.ts                       # [Tahap 1] Re-export modular + AdminProfile, Settings, ActivityLog
├── supabase/
│   ├── config.jsonc                              # Konfigurasi Supabase CLI
│   └── migrations/
│       ├── 20261223163848_create_test_todos.sql  # Tabel uji koneksi `todos` (dipertahankan)
│       ├── 20261224000001_core_schema.sql          # Migrasi 1: enum & 8 tabel inti
│       ├── 20261224000002_constraints_indexes.sql  # Migrasi 2: uq_loans_active_phone, indeks, is_active_admin()
│       ├── 20261224000003_rls_and_seed.sql         # Migrasi 3: RLS & data contoh
│       └── 20261224000004_rpc_and_storage.sql      # Migrasi 4: RPC atomik (*_loan_tx) & bucket book-covers
├── integrations/
│   └── google-apps-script/
│       └── form-submit.gs                # Skrip Google Form onFormSubmit (LockService + response.getId())
├── tests/                                # Unit test logika HP, WITA, stok, & validasi payload
├── docs/SETUP_GUIDE.md                   # Petunjuk setup Supabase, Google Form, & Vercel
├── .env.example                          # Placeholder variabel lingkungan tanpa nilai rahasia
├── package.json
└── README.md
```

---

## Relasi Database & Integritas Data

Migrasi SQL (`20261224000001` sampai `20261224000003`) membentuk tabel-tabel berikut:

1. **`admin_profiles`** (`auth_user_id` → `auth.users.id`): Maksimal 3 akun admin terpisah tanpa pendaftaran admin publik.
2. **`books`**: Data katalog, lokasi rak, `stok_total`, `stok_tersedia`, `stok_perbaikan`, dan `status` (`tersedia`, `dalam_perbaikan`, `nonaktif`).
   - Dijaga constraint: `stok_total >= 0`, `stok_tersedia >= 0`, `stok_perbaikan >= 0`, dan `stok_tersedia + stok_perbaikan <= stok_total`.
   - Buku yang sudah memiliki riwayat peminjaman tidak dihapus (`on delete restrict` pada `loans.book_id`), melainkan diarsipkan (`status = 'nonaktif'`).
3. **`request_codes`** (`book_id` → `books.id`): Kode pengajuan sementara yang terikat pada 1 buku, dilengkapi `status_penggunaan` (`aktif`, `digunakan`, `kedaluwarsa`), `expires_at`, dan `used_at`.
   - **Konfigurasi prototype:** `settings.request_code_ttl_hours` bernilai awal `24` jam. Ini **bukan** aturan komunitas yang sudah disepakati dan dapat diubah pengelola.
4. **`form_submissions`** (`loan_id` → `loans.id`): Menyimpan `id_respons_unik` (unik, anti-duplikasi), `kode_pengajuan`, `raw_payload`, `status_pemrosesan` (`pending`, `processed`, `failed`, `duplicate_ignored`, `kode_tidak_valid`, `kode_kedaluwarsa`), dan `pesan_error`.
   - Membedakan jelas antara kode salah/kedaluwarsa di respons formulir dengan status peminjaman `ditolak`.
5. **`loans`** (`book_id` → `books.id`, `submission_id` → `form_submissions.id`, `request_code_id` → `request_codes.id`):
   - Menyimpan 8 status: `menunggu_verifikasi`, `disetujui`, `ditolak`, `dibatalkan`, `dipinjam`, `terlambat`, `dikembalikan`, `hilang`.
   - Menyimpan `approved_at`, `tanggal_serah_terima`, `tanggal_jatuh_tempo`, `batas_kembali_at`, dan `tanggal_kembali_aktual`.
   - *Partial unique index* `idx_loans_one_active_per_phone` memastikan maksimal 1 reservasi/pinjaman aktif (`disetujui`, `dipinjam`, `terlambat`) per `no_hp_normal`.
6. **`loan_events`** (`loan_id` → `loans.id`, `admin_id` → `admin_profiles.id`): Jejak peristiwa penting setiap peminjaman.
7. **`settings`** (`id = 1`, `updated_by` → `admin_profiles.id`): Jadwal kegiatan, `jam_mulai`, `jam_selesai`, `konfirmasi_jam_selesai`, `zona_waktu` (`Asia/Makassar`), `request_code_ttl_hours`, URL Google Form & Sheet, dan placeholder 5 keputusan terbuka.
8. **`activity_logs`** (`admin_id` → `admin_profiles.id`): Catatan audit tindakan penting admin.

**Keamanan & Privasi Data:**
- Row Level Security (RLS) aktif pada seluruh tabel.
- Pengunjung publik hanya dapat mengakses buku non-arsip (`public_catalog_books` / `books.status <> 'nonaktif'`) dan pengaturan publik aman (`get_public_settings()`).
- Tabel `loans`, `form_submissions`, `request_codes`, `loan_events`, `activity_logs`, `admin_profiles`, dan `settings` tidak dapat dibaca secara publik.
- Seluruh fungsi transaksi mutasi (`approve_loan_tx`, `reject_loan_tx`, `cancel_loan_tx`, `handover_loan_tx`, `return_loan_tx`, `resolve_book_inspection_tx`, `mark_overdue_loans_tx`) dibatasi hanya untuk `service_role` (dipanggil oleh endpoint server setelah verifikasi sesi admin).
- Pada `approve_loan_tx`, konsistensi paralel dijaga dengan kombinasi `SELECT ... FOR UPDATE` pada baris `loans` dan `books`, **`pg_advisory_xact_lock`** berbasis hash `no_hp_normal`, dan *partial unique index*.

---

## Pendekatan Status `terlambat` (Konsisten)

Untuk menjaga konsistensi pada infrastruktur serverless paket gratis (tanpa *cron job* berbayar):

- **Sumber kebenaran utama:** Status efektif **`terlambat` dihitung secara dinamis di server** setiap kali data dasbor/peminjaman dibaca, berdasarkan:
  1. `tanggal_kembali_aktual IS NULL` (belum dikembalikan),
  2. `status` saat ini masih `dipinjam` (atau `terlambat`),
  3. `tanggal_jatuh_tempo` dan `jam_selesai` kegiatan dari tabel `settings` dalam zona waktu `Asia/Makassar`.
- **Alasan:** Tidak memerlukan penjadwal latar belakang berbayar dan menghindarkan dasbor menampilkan status yang terlambat diperbarui. Jika `jam_selesai` belum dikonfirmasi/kosong, sistem menampilkan peringatan kepada admin dan **tidak** diam-diam mengarang jam batas baru.
- Nilai `'terlambat'` tetap dipertahankan dalam *check constraint* `loans.status` agar RPC opsional `mark_overdue_loans_tx` dapat dipakai admin apabila ingin membekukan status dan mencatat peristiwa `marked_overdue` ke `loan_events`.

---

## Keputusan yang Belum Disepakati (Keputusan Terbuka)

Aturan berikut **sengaja tidak ditetapkan secara sepihak** dan tidak memiliki otomatisasi (tidak ada pembatalan otomatis, perpanjangan otomatis, atau penghapusan data otomatis):

1. Batas waktu reservasi yang belum diambil sebelum boleh dibatalkan.
2. Penanganan tanggal jatuh tempo jika kegiatan Lapak Baca libur pada hari jatuh tempo.
3. Masa penyimpanan data pribadi peminjam setelah transaksi selesai.
4. Kebijakan beberapa pengajuan menunggu (`menunggu_verifikasi`) dari orang/nomor yang sama.
5. Prosedur penyelesaian tanggung jawab jika buku hilang.

Kelimanya dicatat sebagai kolom placeholder (`TODO` + bendera `_final = false`) pada tabel `settings`.

---

## Setup Lokal Awal

1. **Pasang dependensi dengan Node.js 22 (minimal 22.15) dan npm.** Gunakan `package-lock.json` sebagai acuan untuk instalasi lokal, CI, dan Docker:
   ```bash
   npm ci
   ```
2. **Salin konfigurasi lingkungan:**
   ```bash
   cp .env.example .env.local
   ```
   Isi nilai `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dan `WEBHOOK_SECRET`. Jangan gunakan prefix `NEXT_PUBLIC_` pada secret server-only.
3. **Jalankan migrasi SQL di Supabase SQL Editor secara berurutan:**
   *(Catatan: `20261223163848_create_test_todos.sql` sudah dijalankan dan dipertahankan sebagai uji koneksi `/api/health/todos`.)*
   1. `supabase/migrations/20261224000001_core_schema.sql`
   2. `supabase/migrations/20261224000002_constraints_indexes.sql`
   3. `supabase/migrations/20261224000003_rls_and_seed.sql`
   4. `supabase/migrations/20261224000004_rpc_and_storage.sql`
4. **Daftarkan maksimal 3 akun admin** secara manual di Supabase Auth → tambahkan baris terkait (`id` + `full_name`) ke `public.admin_profiles`.
5. **Jalankan aplikasi lokal:**
   ```bash
   npm run dev
   ```

### Docker lokal

```bash
docker compose --env-file .env.local up --build -d
```

Buka `http://localhost:3001`. Set `DOCKER_PORT` di `.env.local` untuk mengganti port Docker; Next.js dev tetap di `3000`. Dua variabel `NEXT_PUBLIC_SUPABASE_*` diperlukan saat build dan runtime. `SUPABASE_SERVICE_ROLE_KEY` dan `WEBHOOK_SECRET` hanya diberikan saat runtime. Build ulang jika nilai publik berubah.

### Pemeriksaan sebelum commit

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Gunakan `npm run clean` hanya setelah menghentikan server pengembangan.

---

## Prosedur Backup & Pemulihan Ringkas

- **Backup berkala:** Ekspor CSV data peminjaman dan buku dari dasbor admin, serta simpan salinan Google Sheet respons formulir di akun komunitas.
- **Backup skema & database:** Simpan seluruh migrasi SQL di repositori dan lakukan ekspor skema/data berkala menggunakan Supabase Dashboard atau `pg_dump` (sesuai batas paket yang digunakan).
- **Pemulihan:** Jalankan ulang migrasi `20261224000001`–`20261224000004` pada proyek Supabase baru, pulihkan data tabel berurutan (`admin_profiles` → `books` → `settings` → `request_codes` → `form_submissions` → `loans` → `loan_events` → `activity_logs`), lalu verifikasi konsistensi `available_stock <= total_stock`.

---

## Status Verifikasi Jujur

- **Sudah terhubung & diverifikasi live:** Proyek Supabase `xyjmhfsosmurcfawnpcq` terhubung ke `.env.local` (publishable key), dan tabel `todos` (`20261223163848_create_test_todos.sql`) terbaca melalui `/api/health/todos`.
- **Sudah diperiksa secara lokal:** Kompilasi TypeScript/Next.js (`next build` & `tsc`), pemeriksaan `eslint`, serta seluruh pengujian unit logika murni (`tests/`).
- **Verifikasi Supabase live:** Pemeriksaan baca untuk `todos`, `books`, dan `get_public_settings` bukan bukti bahwa seluruh migrasi telah diterapkan. Periksa riwayat migrasi dan ikuti [panduan setup](docs/SETUP_GUIDE.md) sebelum menerapkan migrasi yang belum ada. Jangan jalankan ulang migrasi yang sudah diterapkan.
- **Pengujian yang masih memerlukan verifikasi manual/live setelah migrasi:** Konkurensi dua admin pada stok terakhir dan nomor HP yang sama di PostgreSQL nyata, deduplikasi webhook dari trigger Google Form asli (`integrations/google-apps-script/form-submit.gs`), login admin, serta ekspor/impor CSV pada akun komunitas.
