# LAPAK BACA — BLUEPRINT MVP

**Status dokumen:** Final untuk Prototype iterasi 1.  
**Komunitas:** Bale Literasi  
**Lokasi:** Panggung Penghormatan, Desa Anjani, Kecamatan Suralaga, Kabupaten Lombok Timur, Nusa Tenggara Barat, Indonesia, Kode Pos 83652  
**Kegiatan:** Sabtu dan Minggu, sekitar 16.00–18.00 WITA  
**Metode pengembangan:** SDLC Prototype/Evolutionary  
**Target awal:** Biaya operasional Rp0/bulan; bukan jaminan biaya tetap nol.

---

## 1. Tujuan dan ruang lingkup MVP

Membangun situs web publik untuk katalog dan pengajuan peminjaman buku, serta dasbor untuk tiga admin agar dapat:

- melihat katalog dan stok buku;
- menerima pengajuan melalui Google Form;
- memverifikasi, menyetujui, atau menolak pengajuan;
- mencatat reservasi stok, serah-terima, pengembalian, serta kondisi buku;
- melihat pengingat jatuh tempo pada dasbor.

MVP **tidak** mencakup pendaftaran akun untuk peminjam, notifikasi otomatis WhatsApp, e-commerce, atau sistem denda otomatis.

## 2. Aktor dan data yang dikumpulkan

**Pengunjung:** melihat katalog dan meminjam melalui tautan Google Form.  
**Tiga admin:** mengelola buku, stok, dan peminjaman melalui akun masing-masing.  
**Google Form/Sheet:** menerima isian peminjam di akun komunitas.

Data peminjam yang dikumpulkan: nama lengkap, nomor HP, alamat rumah/kos, buku, tanggal rencana kembali, serta kode pengajuan. Data tidak ditampilkan ke publik. Sebelum pengumpulan data diluncurkan, Bale Literasi harus menetapkan **masa penyimpanan data** dan memastikan pemberitahuan privasi pada Google Form jelas.

## 3. Aturan operasional

### 3.1 Jadwal dan pengambilan

- Kegiatan dilaksanakan pada Sabtu dan Minggu sekitar 16.00–18.00 WITA.
- Pengambilan hanya pada saat kegiatan berlangsung.
- Admin mencatat tanggal/jam serah-terima yang sebenarnya.
- Nama, kontak publik, logo, dan jadwal yang dapat berubah harus dapat diperbarui admin; jangan menetapkan jam akhir 18.00 sebagai batas terlambat tanpa konfirmasi.

### 3.2 Pengajuan

- Hanya peminjaman yang stok tersedia yang menampilkan tautan pengajuan di situs.
- Situs membuat **kode pengajuan sementara** setelah pengunjung memulai pengajuan; kode hanya memberi akses ke Google Form dan **bukan bukti persetujuan atau reservasi**.
- Pengunjung mengisi form komunitas dan mengirimnya. Google Form dapat menerima respons meskipun kode sudah tidak dipakai atau stok berubah; sistem harus menandai respons untuk pemeriksaan admin, bukan menganggapnya otomatis sah.
- Webhook atau import manual mencatat respons tanpa duplikasi. Kode harus disimpan terpisah dari nomor HP; jangan menyimpan nomor HP yang belum terverifikasi sebagai identitas tunggal tanpa mekanisme pemeriksaan admin.
- Admin memeriksa nama, kontak, buku, dan tanggal sebelum keputusan.

### 3.3 Persetujuan dan stok

- Stok dikelola oleh admin pada dasbor.
- Sebelum menyetujui, admin memastikan buku tersedia, nomor HP belum memiliki reservasi/pinjaman aktif, dan waktu pengambilan memungkinkan.
- Saat **menyetujui**, kurangi `stok_tersedia` tepat satu buku secara atomik (transaksi database) sebagai reservasi.
- Jika peminjam tidak mengambil buku, admin dapat membatalkan persetujuan dan mengembalikan stok. **Batas otomatis belum ditetapkan**: jangan memakai angka “dua sesi” sampai Bale Literasi menyetujuinya.
- Setelah reservasi disetujui, peminjam tidak boleh memiliki reservasi/pinjaman aktif lain berdasarkan nomor HP yang sama. Pengecekan nomor yang diseragamkan membantu, tetapi tidak menjamin orang yang sama tidak menggunakan nomor berbeda.
- Dua admin tidak boleh menyetujui stok terakhir atau membuat dua reservasi aktif untuk nomor yang sama secara bersamaan.

### 3.4 Serah-terima

Admin mencatat buku benar-benar diserahkan beserta tanggal/jamnya. Status menjadi **Dipinjam**. Pada tahap ini **jangan mengurangi stok lagi**, karena sudah dikurangi saat persetujuan.

### 3.5 Pengembalian dan jatuh tempo

- Peminjam boleh mengembalikan buku selama kegiatan berlangsung, tanpa jam pengembalian khusus yang ditetapkan.
- Maksimal **tujuh hari kalender sejak tanggal serah-terima**.
- **Jatuh tempo:** hari yang sama pada minggu berikutnya. Contoh: buku diserahkan Sabtu 21 Desember 2026 → batas tanggal **Sabtu 28 Desember 2026**, selama kegiatan berlangsung.
- Buku yang belum dicatat dikembalikan setelah kegiatan pada tanggal batas berakhir menjadi **terlambat**. Jangan menghitung terlambat hanya berdasarkan pergantian tanggal tanpa memperhitungkan jam akhir kegiatan.
- Karena jadwal bisa berubah, jam akhir kegiatan perlu dikonfigurasi/konfirmasi. Jika ada libur, status dan penanganannya perlu keputusan admin; jangan diam-diam memperpanjang batas tujuh hari.

### 3.6 Kondisi buku

Saat pengembalian admin mencatat kondisi:

- **Baik:** stok tersedia bertambah satu.
- **Perlu pemeriksaan / rusak ringan:** keputusan layak pinjam atau tidak perlu dicatat; jangan otomatis menambah stok tanpa pemeriksaan.
- **Hilang / tidak dapat dipinjam:** keluarkan dari stok tersedia dan catat tindak lanjut. Jangan memakai status “dikembalikan” untuk buku yang hilang.

## 4. Alur status

| Status | Arti | Stok tersedia |
|---|---|---|
| `menunggu_verifikasi` | Respons form diterima, belum diputuskan admin | Tidak berubah |
| `disetujui` | Admin menyetujui reservasi; belum tentu buku diserahkan | Dikurangi 1 |
| `dibatalkan` | Admin membatalkan reservasi/pinjaman dengan alasan | Disesuaikan transaksi |
| `ditolak` | Admin menolak pengajuan | Tidak berubah |
| `dipinjam` | Admin mencatat buku diserahkan | Sudah dikurangi saat persetujuan |
| `terlambat` | Lewat batas tanggal/jam kegiatan | Tidak berubah |
| `dikembalikan` | Buku diterima kembali dan kondisi dicatat | Bertambah sesuai kondisi |

```mermaid
flowchart TD
  A["Kunjungi katalog"] --> B{"Stok tersedia?"}
  B -- "Tidak" --> C["Tautan pengajuan tidak tersedia"]
  B -- "Ya" --> D["Mulai kode pengajuan sementara"]
  D --> E["Isi dan kirim Google Form"]
  E --> F["Webhook/import mencatat respons"]
  F --> G["Admin memeriksa data"]
  G --> H{"Keputusan admin"}
  H -- "Tolak" --> I["Status: Ditolak"]
  H -- "Setujui setelah cek stok dan nomor" --> J["Status: Disetujui, stok berkurang"]
  J --> K{"Diambil pada kegiatan?"}
  K -- "Tidak, admin membatalkan" --> L["Status: Dibatalkan, stok dikembalikan"]
  K -- "Ya" --> M["Catat serah-terima, status: Dipinjam"]
  M --> N["Pantau H-3, H-2, H-1, H pada dasbor"]
  N --> O{"Dikembalikan saat kegiatan?"}
  O -- "Belum sampai batas" --> P["Tetap Dipinjam"]
  P --> O
  O -- "Lewat batas kegiatan" --> Q["Status: Terlambat"]
  Q --> O
  O -- "Ya" --> R["Catat tanggal dan kondisi buku"]
  R --> S{"Kondisi"}
  S -- "Baik" --> T["Stok tersedia bertambah"]
  S -- "Perlu pemeriksaan" --> U["Putuskan kelayakan stok"]
  S -- "Hilang/tidak layak" --> V["Keluarkan dari stok tersedia"]
  T --> W["Riwayat transaksi selesai"]
  U --> W
  V --> W
```

## 5. Fitur halaman

### Publik

- `/`: informasi Bale Literasi, lokasi, jadwal, cara meminjam, buku pilihan.
- `/katalog`: pencarian, kategori, filter ketersediaan.
- `/buku/[slug]`: sinopsis, penulis, tahun, kategori, rak, jumlah stok, tombol pengajuan jika tersedia.
- `/pinjam/[kode]`: ringkasan buku, kode sementara, tautan Google Form. Tampilkan bahwa pengajuan belum disetujui dan kode bukan reservasi.
- Jangan menampilkan nama/alamat peminjam lain atau data pribadi.

### Admin

- `/admin/login`: tiga akun terpisah.
- `/admin`: jumlah menunggu verifikasi, dipinjam, jatuh tempo dekat, terlambat; daftar tindakan.
- `/admin/buku`: tambah/edit buku, stok, status, cover.
- `/admin/peminjaman`: filter status, detail peminjam untuk admin, aksi setujui/tolak/batalkan/serahkan/kembalikan.
- `/admin/pengaturan`: tautan form dan Sheet, jam kegiatan yang dapat diedit, data admin.

### Pengingat

Dasbor menghitung H-3, H-2, H-1, dan H berdasarkan tanggal jatuh tempo dan jadwal kegiatan. Tidak ada pengiriman WA/email otomatis pada MVP. Admin perlu membuka dasbor; tambahkan indikator jumlah yang perlu perhatian. Jangan menjanjikan pengingat pada waktu tertentu jika tidak ada proses terjadwal yang benar-benar aktif.

## 6. Desain UI

Gaya: **Hangat Editorial Pustaka**, mobile-first.

| Token | Nilai |
|---|---|
| Latar | `#FBF7EF` |
| Kartu | `#FFFFFF`, border `#E7DFCE`, radius 16px |
| Teks utama | `#1F2A24` |
| Teks sekunder | `#6F6A5E` |
| Aksen utama | `#2F6B4F` |
| Aksen kedua | `#C86B4A` |
| Peringatan | `#E8B84B` |
| Bahaya | `#B4443A` |
| Font judul | Fraunces atau Lora |
| Font isi | Plus Jakarta Sans atau Inter |

Status buku: **Tersedia (n)** hijau; **Tersisa 1** kuning; **Stok habis** merah; **Dalam perbaikan** abu. Logo dan identitas visual menyusul.

## 7. Arsitektur teknis dan integrasi

**Rekomendasi awal:** Next.js (App Router, TypeScript) untuk frontend dan API; Supabase PostgreSQL/Auth/Storage; Vercel untuk hosting; Google Form + Google Sheet + Apps Script untuk formulir komunitas. **Periksa ulang batas dan syarat layanan gratis saat implementasi.**

Alur integrasi:

1. Pengunjung menekan tombol di `/pinjam/[kode]`.
2. Google Form mengumpulkan respons di Sheet milik Bale Literasi.
3. Apps Script mengirim respons ke endpoint webhook dengan secret dan ID respons unik yang andal.
4. Endpoint menyimpan respons mentah, menolak duplikasi, lalu mencatatnya sebagai `menunggu_verifikasi` **hanya jika pemeriksaan dasar lulus**; kegagalan dicatat untuk ditinjau admin.
5. Admin mengambil keputusan pada dasbor.

**Penting:** Google Form tidak dapat menjamin kode aktif atau stok masih ada. Form yang sudah tersebar tetap bisa diakses. Karena itu webhook tidak boleh langsung menyetujui peminjaman atau mengurangi stok. Jika webhook gagal, admin harus dapat mengimpor/memproses ulang respons tanpa duplikasi.

### Model data minimum

- `books`: judul, penulis, penerbit, tahun, kategori, ISBN, sinopsis, cover, lokasi rak, stok total, stok tersedia, status, slug unik.
- `loans`: kode pengajuan, nama, nomor HP ternormalisasi, alamat, ID buku, tanggal rencana kembali, tanggal serah-terima, tanggal jatuh tempo, tanggal kembali aktual, status, kondisi, catatan admin, ID respons form unik, waktu dibuat/diubah.
- `loan_events`: ID pinjaman, jenis peristiwa, ID admin, keterangan, waktu.
- `admin_profiles`: ID pengguna auth, nama, kontak internal, status aktif.
- `settings`: konfigurasi jadwal, tautan form, dsb.
- `activity_logs`: tindakan admin dan perubahan penting.
- `form_submissions`: ID respons unik, kode, data mentah, status pemrosesan, pesan kesalahan.

Gunakan constraint stok nonnegatif dan tidak melebihi total; transaksi dengan locking untuk persetujuan dan perubahan stok; log setiap perubahan status.

## 8. Keamanan dan privasi

- Login admin terpisah untuk tiga orang; lindungi seluruh `/admin/*` di server, bukan hanya menyembunyikan tautan.
- Batasi akses Sheet ke pengelola berwenang; aktifkan 2FA.
- Jangan menaruh secret di kode frontend atau repositori publik. Gunakan environment variables yang aman.
- Validasi semua input server-side; webhook harus memeriksa secret dan ID respons unik.
- Terapkan pembatasan laju pada pembuatan kode dan webhook; jangan menganggap nomor HP sebagai identitas yang pasti unik.
- Cantumkan tujuan penggunaan data, hak koreksi/penghapusan sesuai kebijakan komunitas, serta periode simpan yang disepakati sebelum peluncuran.
- Sediakan prosedur backup dan ekspor data. Uji pemulihan sebelum menyimpan data asli.

## 9. Tahapan SDLC Prototype

| Iterasi | Lingkup | Kriteria lulus |
|---|---|---|
| **1. Alur dan wireframe** | Beranda, katalog, detail buku, mockup dasbor, simulasi status | Admin dan calon peminjam memahami alur |
| **2. Fungsi inti** | Database, login 3 admin, katalog, kode, form/webhook/import, persetujuan, stok, serah-terima, kembali | Uji skenario stok terakhir, nomor ganda, form gagal, pembatalan |
| **3. Operasional** | H-3/H-2/H-1/H di dasbor, riwayat, koreksi stok, ekspor, pengaturan jadwal | Uji tanggal WITA, terlambat setelah kegiatan, libur |
| **4. Uji nyata terbatas** | Gunakan data contoh terlebih dahulu; setelah siap, uji dengan kegiatan Lapak Baca | Tidak ada selisih stok; admin dapat menyelesaikan alur |

Prototype yang lolos diuji dapat dikembangkan menjadi sistem operasional (evolutionary prototype). Setiap perubahan kebutuhan dicatat, dinilai dampaknya, diuji, lalu diterapkan.

## 10. Checklist sebelum digunakan dengan data asli

- [ ] Tiga akun admin aktif dan hak akses diuji.
- [ ] Data buku awal dan jumlah eksemplar diperiksa.
- [ ] Google Form dan Sheet berada di akun komunitas; akses terbatas.
- [ ] Alamat dan kontak yang tampil sudah dikonfirmasi.
- [ ] Jam kegiatan dan penanganan libur sudah disepakati.
- [ ] Batas pembatalan reservasi sudah ditentukan.
- [ ] Periode simpan dan penghapusan data pribadi sudah ditentukan.
- [ ] Webhook dan fallback input manual diuji, termasuk respons gagal.
- [ ] Transaksi stok dan satu pinjaman aktif per nomor diuji bersamaan.
- [ ] Backup dan prosedur pemulihan diuji.
- [ ] Uji pada HP untuk koneksi dan ukuran layar kegiatan.

## 11. Keputusan yang masih terbuka

1. Berapa batas waktu reservasi yang belum diambil sebelum admin boleh membatalkan?
2. Bagaimana menangani libur atau jadwal kegiatan berubah pada tanggal jatuh tempo?
3. Berapa lama data nama, nomor HP, dan alamat disimpan setelah transaksi selesai?
4. Apakah satu orang boleh memiliki beberapa pengajuan menunggu untuk buku berbeda? **Rekomendasi MVP:** belum boleh disetujui sebelum pinjaman sebelumnya selesai; kebijakan antrian perlu disepakati.

