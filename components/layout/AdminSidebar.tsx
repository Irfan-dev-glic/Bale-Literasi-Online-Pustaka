'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  BookCopy,
  ClipboardList,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LogOut,
  Settings,
} from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { AdminProfile } from '@/types/admin';
import { startRouteProgress } from './RouteProgressBar';

export const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Ringkasan', icon: LayoutDashboard },
  { href: '/admin/peminjaman', label: 'Peminjaman', icon: ClipboardList },
  { href: '/admin/respons-form', label: 'Respons Form', icon: Inbox },
  { href: '/admin/buku', label: 'Kelola Buku', icon: BookCopy },
  { href: '/admin/pengaturan', label: 'Pengaturan', icon: Settings },
];

export function AdminSidebar({ adminProfile }: { adminProfile: AdminProfile }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      startRouteProgress();
      router.push('/admin/login');
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#90CAF9] lg:bg-[#F0F7FF]">
      <div className="flex h-16 items-center border-b border-[#90CAF9] px-5">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2.5 font-serif text-base font-bold tracking-tight text-[#0B2545] hover:text-[#0D47A1]"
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
      </div>

      <nav aria-label="Menu Admin" className="flex-1 space-y-1 p-3">
        {ADMIN_NAV_ITEMS.map((item) => {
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
  );
}
