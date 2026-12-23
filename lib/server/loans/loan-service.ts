import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { mapDbLoanToLoan } from '@/lib/supabase/schema-adapter';
import type { Loan } from '@/types/loan';
import type { LoanActionInput } from '@/lib/validation/loan-schema';

/**
 * Eksekusi seluruh mutasi status peminjaman melalui RPC PostgreSQL atomik (`*_loan_tx`).
 */
export async function executeLoanAction(params: {
  loanId: string;
  adminId: string;
  input: LoanActionInput;
}): Promise<Loan> {
  const supabase = createSupabaseServiceClient();
  const { loanId, adminId, input } = params;

  switch (input.action) {
    case 'approve': {
      const { data, error } = await supabase.rpc('approve_loan_tx', {
        p_loan_id: loanId,
        p_admin_id: adminId,
        p_note: input.note ?? null,
      });
      if (error) throw new Error(error.message);
      return mapDbLoanToLoan(data as Record<string, unknown>);
    }

    case 'reject': {
      const { data, error } = await supabase.rpc('reject_loan_tx', {
        p_loan_id: loanId,
        p_admin_id: adminId,
        p_reason: input.reason,
      });
      if (error) throw new Error(error.message);
      return mapDbLoanToLoan(data as Record<string, unknown>);
    }

    case 'cancel': {
      const { data, error } = await supabase.rpc('cancel_loan_tx', {
        p_loan_id: loanId,
        p_admin_id: adminId,
        p_reason: input.reason,
      });
      if (error) throw new Error(error.message);
      return mapDbLoanToLoan(data as Record<string, unknown>);
    }

    case 'handover': {
      const { data, error } = await supabase.rpc('handover_loan_tx', {
        p_loan_id: loanId,
        p_admin_id: adminId,
        p_handover_at: input.handedOverAt ?? new Date().toISOString(),
        p_note: input.note ?? null,
      });
      if (error) throw new Error(error.message);
      return mapDbLoanToLoan(data as Record<string, unknown>);
    }

    case 'return': {
      const { data, error } = await supabase.rpc('return_loan_tx', {
        p_loan_id: loanId,
        p_admin_id: adminId,
        p_condition: input.condition,
        p_returned_at: input.returnedAt ?? new Date().toISOString(),
        p_note: input.note ?? null,
      });
      if (error) throw new Error(error.message);
      return mapDbLoanToLoan(data as Record<string, unknown>);
    }
  }
}

export async function listLoansForAdmin(statusFilter?: string): Promise<Loan[]> {
  const supabase = createSupabaseServiceClient();
  let query = supabase
    .from('loans')
    .select(
      '*, book:books(*), form_submission:form_submissions(id, external_response_id, submitted_code, request_code_id)'
    )
    .order('created_at', { ascending: false });

  if (statusFilter && statusFilter !== 'semua' && statusFilter !== 'terlambat') {
    query = query.eq('status', statusFilter);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map(mapDbLoanToLoan);
}
