import test from 'node:test';
import assert from 'node:assert/strict';
import { previewStockTransition } from '../lib/server/loans/inventory-service';

test('persetujuan mengurangi stok sekali, serah-terima tidak mengurangi lagi', () => {
  const initial = { stok_total: 2, stok_tersedia: 2, stok_perbaikan: 0, status: 'tersedia' as const };
  const reserved = previewStockTransition(initial, { type: 'approve_reserve' });
  assert.equal(reserved.stok_tersedia, 1);

  const handedOver = previewStockTransition(reserved, { type: 'handover' });
  assert.equal(handedOver.stok_tersedia, 1);
});

test('pembatalan reservasi mengembalikan stok satu kali', () => {
  const reserved = { stok_total: 2, stok_tersedia: 1, stok_perbaikan: 0, status: 'tersedia' as const };
  const cancelled = previewStockTransition(reserved, { type: 'cancel_reservation' });
  assert.equal(cancelled.stok_tersedia, 2);
});

test('pengembalian layak menambah stok tersedia, perlu pemeriksaan tidak menambah stok tersedia', () => {
  const borrowed = { stok_total: 1, stok_tersedia: 0, stok_perbaikan: 0, status: 'tersedia' as const };

  const goodReturn = previewStockTransition(borrowed, { type: 'return', condition: 'baik' });
  assert.equal(goodReturn.stok_tersedia, 1);
  assert.equal(goodReturn.stok_perbaikan, 0);

  const damagedReturn = previewStockTransition(borrowed, {
    type: 'return',
    condition: 'perlu_pemeriksaan',
  });
  assert.equal(damagedReturn.stok_tersedia, 0);
  assert.equal(damagedReturn.stok_perbaikan, 1);
  assert.equal(damagedReturn.status, 'dalam_perbaikan');
});

test('buku hilang tidak menambah stok tersedia dan tidak mengubah stok total secara diam-diam', () => {
  const borrowed = { stok_total: 1, stok_tersedia: 0, stok_perbaikan: 0, status: 'tersedia' as const };
  const lost = previewStockTransition(borrowed, { type: 'return', condition: 'hilang' });
  assert.equal(lost.stok_tersedia, 0);
  assert.equal(lost.stok_total, 1);
});
