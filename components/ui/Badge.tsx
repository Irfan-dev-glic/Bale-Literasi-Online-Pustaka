import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/format';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'blue' | 'green' | 'amber' | 'red';
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        tone === 'neutral' && 'border-[#BBDEFB] bg-[#EEF6FD] text-[#425B76]',
        tone === 'blue' && 'border-[#90CAF9] bg-[#EEF6FD] text-[#0D47A1]',
        tone === 'green' && 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]',
        tone === 'amber' && 'border-[#D4C39A] bg-[#FFF8E1] text-[#9A5D12]',
        tone === 'red' && 'border-[#B4443A]/35 bg-[#B4443A]/10 text-[#B4443A]',
        className
      )}
      {...props}
    />
  );
}
