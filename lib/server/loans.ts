import { createSupabaseServiceClient } from '@/lib/supabase/server';
import type { Loan, LoanEvent } from '@/types/loan';

export async function getAdminLoans(statusFilter?: string): Promise<Loan[]> {
  const supabase = createSupabaseServiceClient();
  let query = supabase
    .from('loans')
    .select('*, book:books(id, judul, slug, penulis, lokasi_rak, stok_tersedia, stok_total)')
    .order('created_at', { ascending: false });

  if (statusFilter && statusFilter !== 'semua') {
    query = query.eq('status', statusFilter);
  }

  const { data } = await query;
  return (data ?? []) as Loan[];
}

export async function getAdminLoanById(id: string): Promise<{
  loan: Loan | null;
  events: LoanEvent[];
}> {
  const supabase = createSupabaseServiceClient();
  const [{ data: loanRow }, { data: eventsRows }] = await Promise.all([
    supabase
      .from('loans')
      .select('*, book:books(id, judul, slug, penulis, lokasi_rak, stok_tersedia, stok_total)')
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('loan_events')
      .select('*')
      .eq('loan_id', id)
      .order('created_at', { ascending: false }),
  ]);

  return {
    loan: (loanRow as Loan) ?? null,
    events: (eventsRows ?? []) as LoanEvent[],
  };
}

export async function approveLoan(loanId: string, adminId: string, note?: string) {
  const supabase = createSupabaseServiceClient();
  return supabase.rpc('approve_loan_tx', {
    p_loan_id: loanId,
    p_admin_id: adminId,
    p_note: note ?? null,
  });
}

export async function rejectLoan(loanId: string, adminId: string, reason: string) {
  const supabase = createSupabaseServiceClient();
  return supabase.rpc('reject_loan_tx', {
    p_loan_id: loanId,
    p_admin_id: adminId,
    p_reason: reason,
  });
}

export async function cancelLoan(loanId: string, adminId: string, reason: string) {
  const supabase = createSupabaseServiceClient();
  return supabase.rpc('cancel_loan_tx', {
    p_loan_id: loanId,
    p_admin_id: adminId,
    p_reason: reason,
  });
}

export async function deliverLoan(
  loanId: string,
  adminId: string,
  handedOverAt?: string,
  note?: string
) {
  const supabase = createSupabaseServiceClient();
  return supabase.rpc('handover_loan_tx', {
    p_loan_id: loanId,
    p_admin_id: adminId,
    p_handover_at: handedOverAt ?? new Date().toISOString(),
    p_note: note ?? null,
  });
}

export async function returnLoan(
  loanId: string,
  adminId: string,
  condition: 'baik' | 'perlu_pemeriksaan' | 'hilang',
  returnedAt?: string,
  note?: string
) {
  const supabase = createSupabaseServiceClient();
  return supabase.rpc('return_loan_tx', {
    p_loan_id: loanId,
    p_admin_id: adminId,
    p_condition: condition,
    p_returned_at: returnedAt ?? new Date().toISOString(),
    p_note: note ?? null,
  });
}

export async function markOverdueLoans(adminId: string) {
  const supabase = createSupabaseServiceClient();
  return supabase.rpc('mark_overdue_loans_tx', {
    p_admin_id: adminId,
  });
}
