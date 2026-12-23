import test from 'node:test';
import assert from 'node:assert/strict';
import { isSameNormalizedPhone, normalizeIndonesianPhone } from '../lib/utils/phone';

test('normalisasi nomor HP Indonesia menyamakan awalan 08, 62, dan +62', () => {
  assert.equal(normalizeIndonesianPhone('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone('6281234567890'), '6281234567890');
  assert.equal(isSameNormalizedPhone('081234567890', '+62812-3456-7890'), true);
});

test('nomor HP tidak valid ditolak', () => {
  assert.throws(() => normalizeIndonesianPhone('12345'));
  assert.throws(() => normalizeIndonesianPhone('021-555123'));
});
