import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  title: 'VelvetDare — Real-Time Couples Truth & Dare (Hinglish)',
  description:
    'Play intimate, flirty, bold & 18+ spicy Truth & Dare in real-time with your partner (even Long Distance). Zero-repeat Hinglish question engine & live chat.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} dark`}>
      <body className="font-sans velvet-bg text-[#f8f7fc] antialiased selection:bg-[#FF2E7E]/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
