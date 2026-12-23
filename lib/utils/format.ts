import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function generateBorrowCode(): string {
  const now = new Date();
  const yymm = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 4; i++) {
    rand += chars[bytes[i] % chars.length];
  }
  return `BL-${yymm}-${rand}`;
}

export function escapeCsvCell(value: string | null | undefined): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildPrefilledGoogleFormUrl(
  baseUrl: string,
  kode: string,
  bookTitle: string,
  kodeEntry: string,
  bukuEntry: string
): string {
  if (!baseUrl) return '';
  try {
    const url = new URL(baseUrl);
    if (kodeEntry) {
      url.searchParams.set(kodeEntry, kode);
    }
    if (bukuEntry && bookTitle) {
      url.searchParams.set(bukuEntry, bookTitle);
    }
    return url.toString();
  } catch {
    return baseUrl;
  }
}
