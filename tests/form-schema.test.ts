import test from 'node:test';
import assert from 'node:assert/strict';
import { googleFormPayloadSchema } from '../lib/validation/form-schema';

test('tanggal rencana pengembalian > 7 hari sejak form dikirim tetap diterima', () => {
  const parsed = googleFormPayloadSchema.safeParse({
    response_id: '2_ABaOnudExampleId123',
    kode_pengajuan: 'BL-2612-ABCD',
    nama_peminjam: 'Budi Contoh',
    no_hp: '081234567890',
    alamat: 'Desa Anjani, Suralaga',
    book_title: 'Laskar Pelangi',
    tanggal_rencana_kembali: '2027-02-20',
    persetujuan_data: 'Ya, saya setuju',
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.persetujuan_data, true);
    assert.equal(parsed.data.tanggal_rencana_kembali, '2027-02-20');
  }
});

test('payload tanpa response_id unik ditolak', () => {
  const parsed = googleFormPayloadSchema.safeParse({
    response_id: '',
    kode_pengajuan: 'BL-2612-ABCD',
    nama_peminjam: 'Budi Contoh',
    no_hp: '081234567890',
    alamat: 'Desa Anjani, Suralaga',
  });
  assert.equal(parsed.success, false);
});
