'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  BookCopy,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { AdminProfile } from '@/types/database';

interface AdminShellProps {
  adminProfile: AdminProfile;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/admin', label: 'Ringkasan', icon: LayoutDashboard },
  { href: '/admin/peminjaman', label: 'Peminjaman', icon: ClipboardList },
  { href: '/admin/buku', label: 'Kelola Buku', icon: BookCopy },
  { href: '/admin/pengaturan', label: 'Pengaturan', icon: Settings },
];

export function AdminShell({ adminProfile, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push('/admin/login');
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#E3F2FD] text-[#0B2545] lg:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#90CAF9] lg:bg-[#F0F7FF]">
        <div className="flex h-16 items-center border-b border-[#90CAF9] px-5">
          <Link href="/admin" className="font-serif text-base font-bold tracking-tight text-[#0B2545] hover:text-[#0D47A1]">
            Admin Bale Literasi
          </Link>
        </div>

        <nav aria-label="Menu Admin" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[42px] items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#0D47A1] text-[#FFFFFF]'
                    : 'text-[#425B76] hover:bg-[#EEF6FD] hover:text-[#0D47A1]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#BBDEFB] p-4 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-[#0B2545] truncate">{adminProfile.nama}</p>
            <p className="text-[#425B76] truncate">{adminProfile.email}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#BBDEFB] px-3 text-xs font-medium text-[#0D47A1] hover:bg-[#EEF6FD]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lihat Situs Publik</span>
            </Link>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#BBDEFB] px-3 text-xs font-medium text-[#B4443A] hover:bg-[#B4443A]/10"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingOut ? 'Keluar...' : 'Keluar'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#90CAF9] bg-[#F0F7FF]/95 px-4 backdrop-blur-md lg:hidden">
          <Link href="/admin" className="font-serif text-base font-bold tracking-tight text-[#0B2545]">
            Admin Bale Literasi
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu admin' : 'Buka menu admin'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#BBDEFB] bg-[#EEF6FD]/60 text-[#0D47A1]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileOpen && (
          <div className="border-b border-[#BBDEFB] bg-[#FFFFFF] p-4 lg:hidden">
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium ${
                      active ? 'bg-[#0D47A1] text-[#FFFFFF]' : 'text-[#0B2545] hover:bg-[#EEF6FD]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-[#BBDEFB] pt-3 text-xs">
              <span className="font-medium text-[#0B2545]">{adminProfile.nama}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="font-medium text-[#B4443A]"
              >
                Keluar
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
