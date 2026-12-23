import type { BookStatus } from '@/types/book';
import type { ReturnCondition } from '@/types/loan';

export interface StockSnapshot {
  stok_total: number;
  stok_tersedia: number;
  stok_perbaikan: number;
  status: BookStatus;
}

/**
 * Validasi invarian stok sebelum mutasi:
 * - Tidak boleh negatif
 * - stok_tersedia + stok_perbaikan <= stok_total
 */
export function assertStockInvariant(stock: StockSnapshot): void {
  if (stock.stok_total < 0 || stock.stok_tersedia < 0 || stock.stok_perbaikan < 0) {
    throw new Error('Stok tidak boleh bernilai negatif.');
  }
  if (stock.stok_tersedia + stock.stok_perbaikan > stock.stok_total) {
    throw new Error('Jumlah stok tersedia dan perbaikan tidak boleh melebihi stok total.');
  }
}

/**
 * Fungsi murni untuk menghitung perubahan stok saat transisi peminjaman.
 * Mutasi produksi selalu dijalankan melalui RPC PostgreSQL atomik (`*_loan_tx`).
 */
export function previewStockTransition(
  current: StockSnapshot,
  transition:
    | { type: 'approve_reserve' }
    | { type: 'cancel_reservation' }
    | { type: 'handover' }
    | { type: 'return'; condition: ReturnCondition }
): StockSnapshot {
  assertStockInvariant(current);
  const next: StockSnapshot = { ...current };

  switch (transition.type) {
    case 'approve_reserve':
      if (current.status !== 'tersedia' || current.stok_tersedia < 1) {
        throw new Error('Stok tersedia habis atau buku sedang tidak dapat dipinjam.');
      }
      next.stok_tersedia -= 1;
      break;

    case 'cancel_reservation':
      next.stok_tersedia += 1;
      break;

    case 'handover':
      // Stok tidak dikurangi lagi saat serah-terima karena sudah ditahan saat persetujuan.
      break;

    case 'return':
      if (transition.condition === 'baik') {
        next.stok_tersedia += 1;
      } else if (transition.condition === 'perlu_pemeriksaan') {
        next.stok_perbaikan += 1;
        if (next.stok_tersedia === 0) {
          next.status = 'dalam_perbaikan';
        }
      }
      // Kondisi 'hilang': stok_tersedia tetap berkurang & stok_total tidak diubah otomatis
      // sampai prosedur penyelesaian buku hilang disepakati komunitas.
      break;
  }

  assertStockInvariant(next);
  return next;
}
