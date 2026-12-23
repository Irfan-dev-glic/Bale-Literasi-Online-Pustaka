import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/format';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed',
        size === 'sm' ? 'min-h-[36px] rounded-xl px-3.5 text-xs' : 'min-h-[42px] rounded-xl px-5 text-sm',
        variant === 'primary' && 'bg-[#0D47A1] text-[#FFFFFF] hover:bg-[#1565C0]',
        variant === 'secondary' &&
          'border border-[#BBDEFB] bg-[#FFFFFF] text-[#0D47A1] hover:border-[#0D47A1]',
        variant === 'danger' &&
          'border border-[#B4443A]/40 bg-[#FFFFFF] text-[#B4443A] hover:bg-[#B4443A]/10',
        variant === 'ghost' && 'text-[#425B76] hover:bg-[#EEF6FD] hover:text-[#0D47A1]',
        className
      )}
      {...props}
    />
  );
}
