'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BookCoverVisualProps {
  judul: string;
  penulis: string;
  kategori: string;
  coverUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const COVER_TONES = [
  'bg-[#E3F2FD] text-[#0B2545] border-[#90CAF9]',
  'bg-[#BBDEFB]/55 text-[#0B2545] border-[#90CAF9]',
  'bg-[#F0F7FF] text-[#0D47A1] border-[#90CAF9]',
  'bg-[#D6ECFD] text-[#0B2545] border-[#2196F3]/40',
];

function pickTone(seed: string): string {
  let sum = 0;
  for (let i = 0; i < seed.length; i++) {
    sum += seed.charCodeAt(i);
  }
  return COVER_TONES[sum % COVER_TONES.length];
}

export function BookCoverVisual({
  judul,
  penulis,
  kategori,
  coverUrl,
  size = 'md',
}: BookCoverVisualProps) {
  const [imgError, setImgError] = useState(false);

  const aspectClass =
    size === 'sm'
      ? 'aspect-[3/4] w-20 sm:w-24'
      : size === 'lg'
        ? 'aspect-[3/4] w-full max-w-[260px]'
        : 'aspect-[3/4] w-full';

  if (coverUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-[#90CAF9] bg-[#E3F2FD] ${aspectClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverUrl}
          alt={`Sampul buku ${judul}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const tone = pickTone(judul);

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-xl border p-4 ${tone} ${aspectClass}`}
      aria-label={`Ilustrasi sampul buku ${judul}`}
    >
      {/* Garis tipis tulang buku editorial */}
      <div className="pointer-events-none absolute inset-y-0 left-3 w-px bg-[#0D47A1]/15" />

      <div className="pl-2">
        <p className="text-[11px] font-medium tracking-wide text-[#425B76] line-clamp-1">
          {kategori}
        </p>
      </div>

      <div className="my-auto pl-2">
        <p
          className={`font-serif font-semibold leading-snug text-[#0B2545] ${
            size === 'sm'
              ? 'text-xs line-clamp-3'
              : size === 'lg'
                ? 'text-xl line-clamp-4'
                : 'text-base line-clamp-3'
          }`}
        >
          {judul}
        </p>
        {size !== 'sm' && (
          <p className="mt-2 text-xs text-[#425B76] line-clamp-2">{penulis}</p>
        )}
      </div>

      <div className="flex items-center justify-between pl-2 text-[#0D47A1]">
        <span className="text-[10px] tracking-wide">Bale Literasi</span>
        <BookOpen className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
      </div>
    </div>
  );
}
