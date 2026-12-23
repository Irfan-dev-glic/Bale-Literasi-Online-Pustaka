import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/format';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-xl border border-[#BBDEFB] bg-[#EEF6FD]/50 px-3 text-sm text-[#0B2545] placeholder:text-[#425B76]/70 focus:border-[#0D47A1] focus:outline-none',
        className
      )}
      {...props}
    />
  );
}
