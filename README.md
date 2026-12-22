# Lapak Baca — Bale Literasi

Aplikasi web katalog dan manajemen peminjaman buku komunitas **Bale Literasi** yang berlokasi di **Panggung Penghormatan, Desa Anjani, Kecamatan Suralaga, Kabupaten Lombok Timur, NTB 83652**.

MVP ini memfasilitasi alur peminjaman tanpa akun peminjam: **katalog buku → kode pengajuan sementara → Google Form → verifikasi admin → reservasi stok → serah-terima → pengembalian**, dengan pengambilan dan pengembalian buku dilakukan secara langsung saat kegiatan akhir pekan berlangsung (Sabtu–Minggu, zona waktu `Asia/Makassar` / WITA).

---

## Ringkasan Aturan Operasional

- **Jadwal Kegiatan:** Sabtu–Minggu sekitar pukul `16.00–18.00` WITA *(jam selesai dapat dikonfigurasi oleh admin melalui `/admin/pengaturan`)*.
- **Batas Peminjaman:** Maksimal **1 buku aktif** per peminjam berdasarkan nomor HP yang telah dinormalisasi (`08...` → `+628...`), ditegakkan di tingkat basis data menggunakan *partial unique index* dan penguncian baris transaksi (`SELECT ... FOR UPDATE`).
- **Durasi Pinjam:** Maksimal **7 hari kalender** sejak tanggal serah-terima, sehingga tanggal jatuh tempo jatuh pada hari yang sama di minggu berikutnya saat kegiatan berlangsung.
- **Akurasi Stok:**
  - Pembuatan kode pengajuan sementara (`/pinjam/[kode]`) dan masuknya webhook Google Form **tidak mengurangi stok** dan **bukan bukti reservasi**.
  - `stok_tersedia` dikurangi **1 kali** saat admin menyetujui pengajuan (`menunggu_verifikasi` → `disetujui`), dan **tidak** dikurangi lagi saat serah-terima (`disetujui` → `dipinjam`).
  - Saat pengembalian, admin mencatat kondisi buku (`baik`, `perlu_pemeriksaan`, atau `hilang`) dan stok disesuaikan secara atomik.
- **Privasi Peminjam:** Data pribadi peminjam (nama, nomor HP, alamat) tidak pernah ditampilkan di halaman publik dan hanya dapat diakses oleh tiga akun admin terautentikasi.

---

## Fitur Utama

### Halaman Publik
- **`/` (Beranda):** Ringkasan operasional lapak (lokasi, jadwal, aturan pinjam), indikator jumlah koleksi dan eksemplar tersedia, buku pilihan pekan ini, alur peminjaman bernomor, serta komitmen privasi.
- **`/katalog` (Katalog Buku):** Pencarian judul/penulis/kategori/ISBN serta filter kategori dan ketersediaan (`Semua Buku`, `Tersedia`, `Stok Habis`, `Dalam Perbaikan`).
- **`/buku/[slug]` (Detail Buku):** Informasi lengkap buku, sinopsis, ISBN, lokasi rak, status ketersediaan stok, serta tombol **Ajukan Peminjaman**.
- **`/pinjam/[kode]` (Pengajuan & Google Form):** Menampilkan kode pengajuan sementara (beserta tombol salin), peringatan bahwa kode bukan bukti persetujuan/reservasi, serta tautan ke Google Form (mendukung *prefill* kode & judul buku).

### Dasbor Admin (`/admin/*`, diproteksi *server-side*)
- **`/admin/login`:** Halaman masuk khusus pengurus menggunakan Supabase Auth yang diverifikasi terhadap tabel `admin_profiles`.
- **`/admin` (Ringkasan):** Statistik pengajuan dan pinjaman aktif, daftar pengingat jatuh tempo **H-3, H-2, H-1, H, dan Terlambat** berbasis WITA, peringatan pengaturan/kebijakan yang belum final, peringatan respons Google Form yang gagal diproses, serta tombol **Periksa & Tandai Terlambat**.
- **`/admin/peminjaman`:** Verifikasi pengajuan (`Setujui` / `Tolak`), serah-terima buku, pembatalan reservasi, pencatatan pengembalian beserta kondisi buku (`baik` / `perlu_pemeriksaan` / `hilang`), tab log respons Google Form, **import manual** JSON/CSV sebagai *fallback* webhook, dan **ekspor CSV** untuk cadangan data.
- **`/admin/buku`:** Tambah, ubah, arsipkan/nonaktifkan buku, unggah sampul ke Supabase Storage (`book-covers`), serta selesaikan pemeriksaan buku (`perlu_pemeriksaan` → layak pinjam atau rusak/hilang).
- **`/admin/pengaturan`:** Pengaturan jadwal kegiatan, konfirmasi jam selesai kegiatan, URL Google Form & Google Sheet, ID *entry prefill*, serta catatan untuk 4 kebijakan operasional yang masih berstatus `TODO`.

---

## Teknologi yang Digunakan

- **Framework:** Next.js 15 (App Router) & React 19
- **Bahasa:** TypeScript
- **Styling & Animasi:** Tailwind CSS v4, `motion/react`, `lucide-react`
- **Tipografi:** `Plus Jakarta Sans`, `Fraunces`, dan `JetBrains Mono`
- **Backend & Basis Data:** Supabase (PostgreSQL, Supabase Auth, Supabase Storage)
- **Validasi:** Zod
- **Integrasi Form:** Google Form + Google Apps Script (`apps-script/Code.gs`) → `/api/webhook/form`
- **Target Hosting:** Vercel

---

## Struktur Proyek

```text
├── app/
│   ├── page.tsx                        # Halaman beranda publik
│   ├── katalog/page.tsx                # Halaman katalog buku
│   ├── buku/[slug]/page.tsx            # Halaman detail buku
│   ├── pinjam/[kode]/page.tsx          # Halaman kode pengajuan sementara & tautan Google Form
│   ├── admin/
│   │   ├── login/page.tsx              # Halaman masuk admin
│   │   └── (protected)/                # Rute dasbor admin (terproteksi server-side)
│   │       ├── layout.tsx
│   │       ├── page.tsx                # Ringkasan & pengingat H-3..H/terlambat
│   │       ├── buku/page.tsx           # Manajemen katalog & unggah sampul
│   │       ├── peminjaman/page.tsx     # Verifikasi, serah-terima, pengembalian, import & ekspor
│   │       └── pengaturan/page.tsx     # Jadwal, Google Form, & placeholder kebijakan terbuka
│   └── api/
│       ├── borrow-code/route.ts        # Pembuat kode pengajuan sementara
│       ├── webhook/form/route.ts       # Penerima webhook Google Apps Script
│       └── admin/                      # Endpoint API terproteksi untuk admin
├── apps-script/
│   └── Code.gs                         # Skrip Google Form onFormSubmit ke webhook
├── components/
│   ├── public/                         # Komponen UI publik
│   └── admin/                          # Komponen UI dasbor admin
├── docs/
│   └── SETUP_GUIDE.md                  # Petunjuk setup Supabase, Google Form, & Vercel
├── lib/
│   ├── auth.ts                         # Helper verifikasi sesi & peran admin
│   ├── data/public.ts                  # Pengambilan data publik (+ fallback data contoh)
│   ├── submissions/                    # Pemroses payload webhook & import manual
│   ├── supabase/                       # Client browser, server SSR, dan service-role admin
│   ├── validation.ts                   # Skema Zod & normalisasi nomor HP Indonesia
│   └── wita.ts                         # Kalkulasi tanggal jatuh tempo & status H-3..H (WITA)
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql     # Tabel, constraint stok, index, RLS, & bucket Storage
│       ├── 0002_rpc_transactions.sql   # Fungsi RPC atomik dengan SELECT ... FOR UPDATE
│       └── 0003_seed_sample_data.sql   # Data contoh awal (opsional)
├── types/
│   └── database.ts                     # Tipe TypeScript untuk skema database
├── middleware.ts                       # Proteksi rute /admin/*
└── .env.example                        # Contoh variabel lingkungan tanpa secret
```

---

## Menjalankan Secara Lokal

1. **Pasang dependensi:**
   ```bash
   npm install
   ```
2. **Siapkan variabel lingkungan:**
   Salin `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Isi variabel berikut di `.env.local`:
   ```env
   APP_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   WEBHOOK_SECRET=replace-with-strong-random-hex-secret
   ```
   > **Catatan:** Jangan pernah menambahkan prefix `NEXT_PUBLIC_` pada `SUPABASE_SERVICE_ROLE_KEY` maupun `WEBHOOK_SECRET`. Tanpa konfigurasi Supabase, halaman publik tetap dapat dibuka dalam mode pratinjau contoh bawaan, sedangkan login admin dan transaksi database memerlukan proyek Supabase aktif.

3. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000).

4. **Perintah pemeriksaan build & lint:**
   ```bash
   npm run lint
   npm run build
   ```

---

## Setup Supabase, Google Form, dan Vercel

Langkah rinci untuk:
1. Menjalankan migrasi SQL (`0001`–`0003`) dan mendaftarkan 3 akun admin di `admin_profiles`,
2. Membuat Google Form, Google Sheet, dan memasang trigger `apps-script/Code.gs`,
3. Mengatur *Environment Variables* dan men-deploy ke Vercel, serta
4. Prosedur *backup* dan ekspor CSV berkala

tersedia lengkap di [`docs/SETUP_GUIDE.md`](docs/SETUP_GUIDE.md).

---

## Status Kebijakan Terbuka & Catatan Penting

- **Keputusan kebijakan yang belum final:** Batas waktu pembatalan reservasi yang belum diambil, penanganan tanggal jatuh tempo saat kegiatan libur, lama masa simpan & penghapusan data pribadi peminjam, serta kebijakan beberapa pengajuan menunggu untuk nomor HP yang sama sengaja tidak dikarang. Keempatnya tersedia sebagai placeholder konfigurasi (`TODO`) di `/admin/pengaturan` dan memunculkan peringatan di dasbor `/admin` selama belum difinalisasi.
- **Belum ada notifikasi otomatis:** MVP ini tidak mengirim pesan WhatsApp atau email otomatis ke peminjam.
- **Status verifikasi saat ini:** Kompilasi TypeScript/Next.js (`next build`) dan pemeriksaan lint (`eslint .`) telah dijalankan, sedangkan eksekusi migrasi SQL pada instance Supabase live, pengujian trigger Google Form/Apps Script secara langsung, dan deployment Vercel perlu diuji saat proses setup lingkungan produksi Anda.
