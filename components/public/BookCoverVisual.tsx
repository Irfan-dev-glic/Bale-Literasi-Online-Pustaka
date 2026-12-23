'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BookCoverVisualProps {
  judul: string;
  penulis: string;
  kategori: string;
  coverUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'shelf';
}

const COVER_TONES = [
  { bg: 'bg-[#0D47A1]', border: 'border-[#0B2545]/20', text: 'text-[#FFFFFF]', sub: 'text-[#BBDEFB]', accent: 'text-[#90CAF9]' },
  { bg: 'bg-[#1565C0]', border: 'border-[#0D47A1]/20', text: 'text-[#FFFFFF]', sub: 'text-[#E3F2FD]', accent: 'text-[#90CAF9]' },
  { bg: 'bg-[#1E88E5]', border: 'border-[#0D47A1]/20', text: 'text-[#FFFFFF]', sub: 'text-[#E3F2FD]', accent: 'text-[#BBDEFB]' },
  { bg: 'bg-[#0B3C74]', border: 'border-[#0B2545]/25', text: 'text-[#FFFFFF]', sub: 'text-[#BBDEFB]', accent: 'text-[#90CAF9]' },
  { bg: 'bg-[#2196F3]', border: 'border-[#1565C0]/25', text: 'text-[#FFFFFF]', sub: 'text-[#E3F2FD]', accent: 'text-[#FFFFFF]' },
  { bg: 'bg-[#2B5876]', border: 'border-[#0B2545]/25', text: 'text-[#FFFFFF]', sub: 'text-[#DCECFB]', accent: 'text-[#90CAF9]' },
  { bg: 'bg-[#1A4E8A]', border: 'border-[#0B2545]/25', text: 'text-[#FFFFFF]', sub: 'text-[#CFE3FA]', accent: 'text-[#90CAF9]' },
  { bg: 'bg-[#10538A]', border: 'border-[#0B2545]/25', text: 'text-[#FFFFFF]', sub: 'text-[#D6ECFF]', accent: 'text-[#90CAF9]' },
];

function pickTone(seed: string) {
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

  const dimensionClass =
    size === 'sm'
      ? 'aspect-[2/3] w-16 sm:w-20'
      : size === 'shelf'
        ? 'aspect-[2/3] w-full'
        : size === 'lg'
          ? 'aspect-[2/3] w-full max-w-[260px]'
          : 'aspect-[2/3] w-full';

  if (coverUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden rounded-[4px] border border-[#BBDEFB] bg-[#F0F7FF] ${dimensionClass}`}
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
  const compact = size === 'sm';

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-[4px] border ${tone.border} ${tone.bg} ${
        compact ? 'p-2' : size === 'shelf' ? 'p-3' : 'p-4'
      } ${dimensionClass}`}
      aria-label={`Sampul tipografi buku ${judul}`}
    >
      {/* Subtle spine accent */}
      <div className="pointer-events-none absolute inset-y-0 left-1.5 w-px bg-[#FFFFFF]/20" />

      <div className="pl-1.5">
        <p className={`text-[9px] font-semibold uppercase tracking-wider ${tone.sub} line-clamp-1`}>
          {kategori}
        </p>
      </div>

      <div className="my-auto pl-1.5 py-2">
        <p
          className={`font-serif font-bold leading-snug ${tone.text} ${
            compact
              ? 'text-[10px] line-clamp-3'
              : size === 'shelf'
                ? 'text-sm sm:text-base line-clamp-4'
                : size === 'lg'
                  ? 'text-xl sm:text-2xl line-clamp-4'
                  : 'text-base line-clamp-3'
          }`}
        >
          {judul}
        </p>
        {!compact && (
          <p className={`mt-1.5 text-[11px] leading-snug ${tone.sub} line-clamp-2`}>
            {penulis}
          </p>
        )}
      </div>

      <div className={`flex items-center justify-between border-t border-[#FFFFFF]/20 pt-1.5 pl-1.5 ${tone.accent}`}>
        <span className="text-[8px] font-semibold uppercase tracking-wider">Bale Literasi</span>
        <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
}
