'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { AdminProfile } from '@/types/admin';
import { ADMIN_NAV_ITEMS } from './AdminSidebar';
import { startRouteProgress } from './RouteProgressBar';

export function AdminHeader({ adminProfile }: { adminProfile: AdminProfile }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      startRouteProgress();
      router.push('/admin/login');
      router.refresh();
    } catch {
      // Abaikan kegagalan sign out sementara
    }
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#90CAF9] bg-[#F0F7FF]/95 px-4 backdrop-blur-md lg:hidden">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2.5 font-serif text-base font-bold tracking-tight text-[#0B2545]"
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
          <span>Admin Bale Literasi</span>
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
            {ADMIN_NAV_ITEMS.map((item) => {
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
            <button type="button" onClick={handleSignOut} className="font-medium text-[#B4443A]">
              Keluar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
