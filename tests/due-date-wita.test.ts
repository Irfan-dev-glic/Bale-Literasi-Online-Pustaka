import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOfficialDueDate } from '../lib/utils/date';
import { evaluateLoanDueStatus } from '../lib/server/loans/due-date-service';

test('jatuh tempo dihitung 7 hari kalender sejak serah-terima dalam WITA (Asia/Makassar)', () => {
  // Sabtu, 19 Desember 2026 pukul 16.30 WITA = 08:30 UTC
  const handover = new Date('2026-12-19T08:30:00Z');
  const due = calculateOfficialDueDate(handover, '18:00', 'Asia/Makassar');
  assert.equal(due.handoverDateLocal, '2026-12-19');
  assert.equal(due.dueDateLocal, '2026-12-26');
  assert.equal(due.missingClosingTime, false);
  assert.equal(due.dueAtIso, '2026-12-26T10:00:00.000Z');
});

test('pengingat H-3, H-2, H-1, hari-H, dan terlambat mempertimbangkan jam selesai kegiatan', () => {
  // Jatuh tempo 26 Des 2026 s.d. 18.00 WITA
  const h3 = evaluateLoanDueStatus({
    status: 'dipinjam',
    tanggalJatuhTempo: '2026-12-26',
    tanggalKembaliAktual: null,
    jamSelesai: '18:00',
    referenceDate: new Date('2026-12-23T09:00:00Z'), // 23 Des 17:00 WITA
  });
  assert.equal(h3?.bucket, 'H-3');
  assert.equal(h3?.isOverdue, false);

  const h1 = evaluateLoanDueStatus({
    status: 'dipinjam',
    tanggalJatuhTempo: '2026-12-26',
    tanggalKembaliAktual: null,
    jamSelesai: '18:00',
    referenceDate: new Date('2026-12-25T09:00:00Z'),
  });
  assert.equal(h1?.bucket, 'H-1');

  const hariH = evaluateLoanDueStatus({
    status: 'dipinjam',
    tanggalJatuhTempo: '2026-12-26',
    tanggalKembaliAktual: null,
    jamSelesai: '18:00',
    referenceDate: new Date('2026-12-26T09:30:00Z'), // 26 Des 17:30 WITA
  });
  assert.equal(hariH?.bucket, 'H');
  assert.equal(hariH?.isOverdue, false);

  const lewatJam = evaluateLoanDueStatus({
    status: 'dipinjam',
    tanggalJatuhTempo: '2026-12-26',
    tanggalKembaliAktual: null,
    jamSelesai: '18:00',
    referenceDate: new Date('2026-12-26T10:05:00Z'), // 26 Des 18:05 WITA
  });
  assert.equal(lewatJam?.bucket, 'TERLAMBAT');
  assert.equal(lewatJam?.effectiveStatus, 'terlambat');
  assert.equal(lewatJam?.isOverdue, true);
});

test('jika jam akhir kegiatan kosong, sistem memberi peringatan dan tidak mengarang jam batas', () => {
  const result = evaluateLoanDueStatus({
    status: 'dipinjam',
    tanggalJatuhTempo: '2026-12-26',
    tanggalKembaliAktual: null,
    jamSelesai: '',
    referenceDate: new Date('2026-12-26T12:00:00Z'),
  });
  assert.equal(result?.warningMissingClosingTime, true);
  assert.equal(result?.isOverdue, false);
});
