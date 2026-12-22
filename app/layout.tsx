import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-fraunces',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Lapak Baca — Bale Literasi',
  description:
    'Katalog dan layanan peminjaman buku komunitas Bale Literasi di Panggung Penghormatan, Desa Anjani, Kecamatan Suralaga, Lombok Timur, NTB.',
  openGraph: {
    title: 'Lapak Baca — Bale Literasi',
    description:
      'Katalog dan layanan peminjaman buku komunitas Bale Literasi, Desa Anjani, Lombok Timur.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lapak Baca — Bale Literasi',
    description:
      'Katalog dan layanan peminjaman buku komunitas Bale Literasi, Desa Anjani, Lombok Timur.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#E3F2FD] font-sans text-[#0B2545] antialiased selection:bg-[#2196F3]/20 selection:text-[#0D47A1]"
      >
        {children}
      </body>
    </html>
  );
}
