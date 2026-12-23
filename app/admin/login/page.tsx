'use client';

import { Suspense, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2, Lock, AlertCircle } from 'lucide-react';
import {
  createSupabaseBrowserClient,
  isSupabasePublicConfigured,
} from '@/lib/supabase/client';
import { startRouteProgress } from '@/components/layout/RouteProgressBar';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabaseReady = isSupabasePublicConfigured();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextParam = searchParams.get('next');
  const safeNext =
    nextParam && nextParam.startsWith('/admin') && !nextParam.startsWith('//')
      ? nextParam
      : '/admin';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseReady || loading) return;

    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError('Email atau kata sandi tidak sesuai, atau akun belum terdaftar.');
        setLoading(false);
        return;
      }

      startRouteProgress();
      router.push(safeNext);
      router.refresh();
    } catch {
      setError('Gagal menghubungi layanan autentikasi.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#E3F2FD] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#90CAF9] bg-[#FFFFFF]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-[#0B2545] whitespace-nowrap shrink-0"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#061654]">
              <Image
                src="/assets/aistudio/Untitled-2_576aa667.png"
                alt="Logo Bale Literasi"
                width={1080}
                height={1350}
                className="h-full w-full scale-[1.5] object-contain object-[50%_46%]"
              />
            </span>
            <span className="font-serif text-[17px] font-bold tracking-tight text-[#0D47A1]">
              Lapak Baca - Bale Literasi
            </span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center px-4 py-8">
        <h1 className="mx-auto mb-6 max-w-2xl text-center font-serif text-3xl font-bold text-[#0B2545] sm:text-4xl">
          Panel Admin Bale Literasi
        </h1>
        <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#90CAF9] bg-[#FFFFFF] px-5 text-xs font-semibold text-[#0D47A1] transition-colors hover:border-[#0D47A1]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kembali ke Situs Publik</span>
        </Link>

        <div className="mt-4 rounded-[6px] border border-[#90CAF9] bg-[#FFFFFF] p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#0D47A1]">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wide">Dasbor Pengurus</span>
          </div>

          <h2 className="mt-3 font-serif text-2xl font-bold text-[#0B2545]">
            Masuk Admin Bale Literasi
          </h2>
          <p className="mt-1.5 text-sm text-[#425B76]">
            Akses terbatas untuk tiga akun admin komunitas yang terdaftar di Supabase Auth dan
            tabel <code className="font-mono text-xs">admin_profiles</code>.
          </p>

          {!supabaseReady ? (
            <div className="mt-6 rounded-xl border border-[#E8B84B] bg-[#E8B84B]/12 p-4 text-xs leading-relaxed text-[#0B2545]">
              <p className="font-semibold">Supabase belum dikonfigurasi</p>
              <p className="mt-1 text-[#425B76]">
                Isi <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, dan{' '}
                <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> pada variabel
                lingkungan, jalankan migrasi SQL di <code className="font-mono">supabase/migrations/</code>,
                lalu buat 3 akun admin di Supabase Auth.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-[#0B2545]"
                >
                  Email Admin
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin1@baleliterasi.id"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3.5 text-sm text-[#0B2545] placeholder:text-[#425B76]/60 focus:border-[#0D47A1] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-[#0B2545]"
                >
                  Kata Sandi
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3.5 text-sm text-[#0B2545] placeholder:text-[#425B76]/60 focus:border-[#0D47A1] focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#B4443A]/40 bg-[#B4443A]/10 p-3 text-xs text-[#B4443A]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D47A1] px-5 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1565C0] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Memeriksa sesi...</span>
                  </>
                ) : (
                  <span>Masuk ke Dasbor</span>
                )}
              </button>
            </form>
          )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#E3F2FD] flex items-center justify-center text-sm text-[#425B76]">
          Memuat halaman masuk admin...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
