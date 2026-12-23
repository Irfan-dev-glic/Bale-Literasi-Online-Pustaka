export interface StockCheckInput {
  stok_total: number;
  stok_tersedia: number;
  stok_perbaikan: number;
}

export function validateStockConsistency(stock: StockCheckInput): string | null {
  if (stock.stok_total < 0 || stock.stok_tersedia < 0 || stock.stok_perbaikan < 0) {
    return 'Jumlah stok tidak boleh bernilai negatif.';
  }
  if (stock.stok_tersedia + stock.stok_perbaikan > stock.stok_total) {
    return 'Jumlah stok tersedia + stok perbaikan tidak boleh melebihi stok total.';
  }
  return null;
}

export async function resolveBookInspection(params: {
  supabase: ReturnType<typeof import('@/lib/supabase/server').createSupabaseServiceClient>;
  bookId: string;
  adminId: string;
  outcome: 'layak' | 'tidak_layak';
  note?: string;
}) {
  return params.supabase.rpc('resolve_book_inspection_tx', {
    p_book_id: params.bookId,
    p_admin_id: params.adminId,
    p_outcome: params.outcome,
    p_note: params.note ?? null,
  });
}
