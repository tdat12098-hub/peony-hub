import type { Metadata } from 'next';
import { Fraunces, Nunito, Caveat } from 'next/font/google';
import './globals.css';

const display = Fraunces({ subsets: ['latin', 'vietnamese'], variable: '--font-display' });
const body = Nunito({ subsets: ['latin', 'vietnamese'], variable: '--font-body' });
const hand = Caveat({ subsets: ['latin', 'vietnamese'], variable: '--font-hand' });

export const metadata: Metadata = {
  title: 'Peony Study Hub',
  description: 'Không gian học tập và lưu trữ tri thức cho nhóm bạn thân',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${display.variable} ${body.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
