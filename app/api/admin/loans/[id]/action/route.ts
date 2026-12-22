import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdmin } from '@/lib/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('approve'),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal('reject'),
    reason: z.string().trim().min(3, 'Alasan penolakan minimal 3 karakter').max(500),
  }),
  z.object({
    action: z.literal('cancel'),
    reason: z.string().trim().min(3, 'Alasan pembatalan minimal 3 karakter').max(500),
  }),
  z.object({
    action: z.literal('handover'),
    handedOverAt: z.string().datetime().optional(),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal('return'),
    condition: z.enum(['baik', 'perlu_pemeriksaan', 'hilang']),
    returnedAt: z.string().datetime().optional(),
    note: z.string().trim().max(500).optional(),
  }),
]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: issue?.message ?? 'Parameter aksi tidak valid.' },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const supabase = createSupabaseServiceClient();

  if (payload.action === 'approve') {
    const { data, error } = await supabase.rpc('approve_loan_tx', {
      p_loan_id: id,
      p_admin_id: admin.profile.id,
      p_note: payload.note ?? null,
    });

    if (error) {
      const isConflict =
        error.code === '23505' ||
        error.message.includes('memiliki reservasi') ||
        error.message.includes('habis');
      return NextResponse.json({ error: error.message }, { status: isConflict ? 409 : 400 });
    }
    return NextResponse.json({ loan: data });
  }

  if (payload.action === 'reject') {
    const { data, error } = await supabase.rpc('reject_loan_tx', {
      p_loan_id: id,
      p_admin_id: admin.profile.id,
      p_reason: payload.reason,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ loan: data });
  }

  if (payload.action === 'cancel') {
    const { data, error } = await supabase.rpc('cancel_loan_tx', {
      p_loan_id: id,
      p_admin_id: admin.profile.id,
      p_reason: payload.reason,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ loan: data });
  }

  if (payload.action === 'handover') {
    const { data, error } = await supabase.rpc('handover_loan_tx', {
      p_loan_id: id,
      p_admin_id: admin.profile.id,
      p_handover_at: payload.handedOverAt ?? new Date().toISOString(),
      p_note: payload.note ?? null,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ loan: data });
  }

  // payload.action === 'return'
  if (
    (payload.condition === 'perlu_pemeriksaan' || payload.condition === 'hilang') &&
    (!payload.note || payload.note.trim().length < 3)
  ) {
    return NextResponse.json(
      { error: 'Catatan tindak lanjut wajib diisi minimal 3 karakter untuk kondisi ini.' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc('return_loan_tx', {
    p_loan_id: id,
    p_admin_id: admin.profile.id,
    p_condition: payload.condition,
    p_returned_at: payload.returnedAt ?? new Date().toISOString(),
    p_note: payload.note ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ loan: data });
}
