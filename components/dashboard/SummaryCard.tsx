import Link from 'next/link';

interface SummaryCardProps {
  href: string;
  label: string;
  value: string | number;
  hint: string;
  tone?: 'blue' | 'navy' | 'red';
}

export function SummaryCard({ href, label, value, hint, tone = 'blue' }: SummaryCardProps) {
  const valueClass =
    tone === 'red' ? 'text-[#B4443A]' : tone === 'navy' ? 'text-[#0B2545]' : 'text-[#0D47A1]';
  const hoverBorder = tone === 'red' ? 'hover:border-[#B4443A]' : 'hover:border-[#0D47A1]';

  return (
    <Link
      href={href}
      className={`rounded-xl border border-[#BBDEFB] bg-[#FFFFFF] p-5 transition-colors ${hoverBorder}`}
    >
      <p className="text-xs font-medium text-[#425B76]">{label}</p>
      <p className={`mt-2 font-sans text-3xl font-bold tabular-nums ${valueClass}`}>{value}</p>
      <p className="mt-1 text-xs text-[#425B76]">{hint}</p>
    </Link>
  );
}
