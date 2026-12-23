import { redirect } from 'next/navigation';
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from '@/lib/supabase/server';
import type { AdminProfile } from '@/types/admin';

export interface AuthenticatedAdminContext {
  userId: string;
  email: string;
  profile: AdminProfile;
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdminContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const queryClient = isServiceRoleConfigured() ? createSupabaseServiceClient() : supabase;
    const { data: profile, error: profileError } = await queryClient
      .from('admin_profiles')
      .select('*')
      .eq('auth_user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (profileError || !profile) {
      return null;
    }

    return {
      userId: user.id,
      email: user.email ?? profile.email,
      profile: profile as AdminProfile,
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AuthenticatedAdminContext> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect('/admin/login');
  }
  return admin;
}
