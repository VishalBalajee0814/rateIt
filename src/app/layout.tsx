import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const sans = Plus_Jakarta_Sans({ variable: '--font-sans', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'RateIt - Rate the World Beautifully',
  description: 'Share outfits, rooms, playlists, plates, and side hustles. Bring the taste, get the score.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
