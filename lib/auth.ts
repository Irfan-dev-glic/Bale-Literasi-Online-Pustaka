import { redirect } from 'next/navigation';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { createSupabaseServiceClient, isServiceRoleConfigured } from '@/lib/supabase/admin';
import { AdminProfile } from '@/types/database';

export interface AuthenticatedAdminContext {
  userId: string;
  email: string;
  profile: AdminProfile;
}

/**
 * Mengambil profil admin aktif yang terautentikasi di sisi server.
 * Mengembalikan null jika belum login, Supabase belum dikonfigurasi, atau akun bukan admin aktif.
 */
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

    // Cek admin_profiles via service role jika tersedia, atau via RLS user session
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

/**
 * Wajib dipanggil pada seluruh halaman Server Component di bawah /admin/(protected)
 */
export async function requireAdmin(): Promise<AuthenticatedAdminContext> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect('/admin/login');
  }
  return admin;
}
