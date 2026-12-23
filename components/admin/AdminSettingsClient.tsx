'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, Save } from 'lucide-react';
import { AdminProfile, AdminSettings } from '@/types/database';

interface AdminSettingsClientProps {
  initialSettings: AdminSettings;
  admins: AdminProfile[];
}

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function AdminSettingsClient({
  initialSettings,
  admins,
}: AdminSettingsClientProps) {
  const router = useRouter();
  const [form, setForm] = useState<AdminSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function toggleDay(day: string) {
    setForm((prev) => {
      const exists = prev.hari_kegiatan.includes(day);
      const next = exists
        ? prev.hari_kegiatan.filter((d) => d !== day)
        : [...prev.hari_kegiatan, day];
      return { ...prev, hari_kegiatan: next.length > 0 ? next : prev.hari_kegiatan };
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_komunitas: form.nama_komunitas,
          alamat_komunitas: form.alamat_komunitas,
          kontak_publik: form.kontak_publik,
          hari_kegiatan: form.hari_kegiatan,
          jam_mulai: form.jam_mulai,
          jam_selesai: form.jam_selesai,
          konfirmasi_jam_selesai: form.konfirmasi_jam_selesai,
          google_form_url: form.google_form_url,
          google_sheet_url: form.google_sheet_url,
          prefill_kode_entry: form.prefill_kode_entry,
          prefill_buku_entry: form.prefill_buku_entry,
          privasi_ringkas: form.privasi_ringkas,
          batas_batal_reservasi_note: form.batas_batal_reservasi_note,
          batas_batal_reservasi_final: form.batas_batal_reservasi_final,
          penanganan_libur_note: form.penanganan_libur_note,
          penanganan_libur_final: form.penanganan_libur_final,
          masa_simpan_data_note: form.masa_simpan_data_note,
          masa_simpan_data_final: form.masa_simpan_data_final,
          kebijakan_pengajuan_ganda_note: form.kebijakan_pengajuan_ganda_note,
          kebijakan_pengajuan_ganda_final: form.kebijakan_pengajuan_ganda_final,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Gagal menyimpan pengaturan.');
        setSaving(false);
        return;
      }

      setForm(data.settings);
      setSuccessMsg('Pengaturan berhasil disimpan.');
      router.refresh();
    } catch {
      setErrorMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[#BBDEFB] pb-5">
        <p className="text-sm font-medium text-[#0D47A1]">Konfigurasi Sistem &amp; Kebijakan</p>
        <h1 className="mt-1 font-sans text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
          Pengaturan Bale Literasi
        </h1>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identitas & Jadwal */}
        <section className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6 space-y-4">
          <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
            Identitas &amp; Jadwal Kegiatan (WITA)
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#0B2545]">Nama Komunitas</label>
              <input
                required
                value={form.nama_komunitas}
                onChange={(e) => setForm({ ...form, nama_komunitas: e.target.value })}
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2545]">Kontak Publik</label>
              <input
                required
                value={form.kontak_publik}
                onChange={(e) => setForm({ ...form, kontak_publik: e.target.value })}
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0B2545]">Alamat Lokasi</label>
              <input
                required
                value={form.alamat_komunitas}
                onChange={(e) => setForm({ ...form, alamat_komunitas: e.target.value })}
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0B2545]">Hari Kegiatan</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const active = form.hari_kegiatan.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`min-h-[36px] rounded-xl px-3 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#0D47A1] text-[#FFFFFF]'
                          : 'border border-[#BBDEFB] bg-[#EEF6FD]/50 text-[#425B76]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2545]">Jam Mulai (WITA)</label>
              <input
                type="time"
                required
                value={form.jam_mulai}
                onChange={(e) => setForm({ ...form, jam_mulai: e.target.value })}
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2545]">
                Jam Selesai / Batas Terlambat (WITA)
              </label>
              <input
                type="time"
                required
                value={form.jam_selesai}
                onChange={(e) => setForm({ ...form, jam_selesai: e.target.value })}
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2 flex items-start gap-2.5 rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 p-3.5">
              <input
                id="konfirmasi_jam_selesai"
                type="checkbox"
                checked={form.konfirmasi_jam_selesai}
                onChange={(e) => setForm({ ...form, konfirmasi_jam_selesai: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#0D47A1]"
              />
              <label htmlFor="konfirmasi_jam_selesai" className="text-xs leading-relaxed text-[#0B2545]">
                <strong>Konfirmasi jam selesai kegiatan:</strong> Centang jika pengurus sudah
                menyepakati jam selesai di atas sebagai batas resmi penandaan status terlambat
                (jangan dianggap permanen sebelum disepakati).
              </label>
            </div>
          </div>
        </section>

        {/* Tautan Google Form & Sheet */}
        <section className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6 space-y-4">
          <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
            Integrasi Google Form &amp; Sheet
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0B2545]">
                URL Google Form Peminjaman
              </label>
              <input
                type="url"
                value={form.google_form_url}
                onChange={(e) => setForm({ ...form, google_form_url: e.target.value })}
                placeholder="https://docs.google.com/forms/d/e/.../viewform"
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-xs font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0B2545]">
                URL Google Sheet Respons (Khusus Admin)
              </label>
              <input
                type="url"
                value={form.google_sheet_url}
                onChange={(e) => setForm({ ...form, google_sheet_url: e.target.value })}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2545]">
                Prefill Entry ID Kode Pengajuan (Opsional)
              </label>
              <input
                value={form.prefill_kode_entry}
                onChange={(e) => setForm({ ...form, prefill_kode_entry: e.target.value })}
                placeholder="entry.123456789"
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B2545]">
                Prefill Entry ID Judul Buku (Opsional)
              </label>
              <input
                value={form.prefill_buku_entry}
                onChange={(e) => setForm({ ...form, prefill_buku_entry: e.target.value })}
                placeholder="entry.987654321"
                className="mt-1 h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-xs font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0B2545]">
                Ringkasan Pemberitahuan Privasi Publik
              </label>
              <textarea
                rows={2}
                required
                value={form.privasi_ringkas}
                onChange={(e) => setForm({ ...form, privasi_ringkas: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 p-3 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Placeholder Keputusan Terbuka (Blueprint Bagian 11) */}
        <section className="rounded-xl border border-[#E8B84B] bg-[#FFFFFF] p-6 space-y-5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A5D12]" aria-hidden="true" />
            <div>
              <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
                Keputusan Operasional Terbuka (TODO Sebelum Peluncuran Penuh)
              </h2>
              <p className="mt-1 text-xs text-[#425B76]">
                Empat aturan berikut belum ditetapkan permanen di blueprint. Catat kesepakatan
                komunitas dan centang konfirmasi bila sudah final.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {[
              {
                title: '1. Batas Waktu Pembatalan Reservasi yang Belum Diambil',
                noteKey: 'batas_batal_reservasi_note' as const,
                finalKey: 'batas_batal_reservasi_final' as const,
              },
              {
                title: '2. Penanganan Libur / Perubahan Jadwal Kegiatan pada Tanggal Jatuh Tempo',
                noteKey: 'penanganan_libur_note' as const,
                finalKey: 'penanganan_libur_final' as const,
              },
              {
                title: '3. Masa Simpan & Penghapusan Data Pribadi Peminjam',
                noteKey: 'masa_simpan_data_note' as const,
                finalKey: 'masa_simpan_data_final' as const,
              },
              {
                title: '4. Kebijakan Beberapa Pengajuan Menunggu untuk Peminjam yang Sama',
                noteKey: 'kebijakan_pengajuan_ganda_note' as const,
                finalKey: 'kebijakan_pengajuan_ganda_final' as const,
              },
            ].map((item) => (
              <div
                key={item.noteKey}
                className="rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/45 p-4 space-y-2.5"
              >
                <p className="text-xs font-semibold text-[#0B2545]">{item.title}</p>
                <textarea
                  rows={2}
                  value={form[item.noteKey]}
                  onChange={(e) => setForm({ ...form, [item.noteKey]: e.target.value })}
                  className="w-full rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-2.5 text-xs text-[#0B2545]"
                />
                <label className="flex items-center gap-2 text-xs text-[#0B2545]">
                  <input
                    type="checkbox"
                    checked={form[item.finalKey]}
                    onChange={(e) => setForm({ ...form, [item.finalKey]: e.target.checked })}
                    className="h-4 w-4 accent-[#0D47A1]"
                  />
                  <span>Sudah disepakati final oleh pengurus Bale Literasi</span>
                </label>
              </div>
            ))}
          </div>
        </section>

        {errorMsg && (
          <div className="rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3.5 text-xs text-[#B4443A]">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-[#0D47A1]/40 bg-[#FFFFFF] p-3.5 text-xs font-medium text-[#0D47A1]">
            <CheckCircle2 className="h-4 w-4 text-[#0D47A1]" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#0D47A1] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1565C0] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </form>

      {/* Daftar Tiga Akun Admin */}
      <section className="rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-6">
        <h2 className="font-sans text-lg font-bold tracking-tight text-[#0B2545]">
          Daftar Akun Admin Terdaftar ({admins.length}/3)
        </h2>
        <p className="mt-1 text-xs text-[#425B76]">
          Penambahan atau penonaktifan akun admin dilakukan melalui Supabase Authentication dan
          tabel <code className="font-mono">admin_profiles</code> sesuai panduan setup.
        </p>

        <div className="mt-4 divide-y divide-[#BBDEFB]">
          {admins.map((adm) => (
            <div key={adm.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-medium text-[#0B2545]">{adm.nama}</p>
                <p className="text-xs text-[#425B76]">
                  {adm.email} · Peran: {adm.peran}
                </p>
              </div>
              <span
                className={`text-xs font-medium ${
                  adm.is_active ? 'text-[#0D47A1]' : 'text-[#B4443A]'
                }`}
              >
                {adm.is_active ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
