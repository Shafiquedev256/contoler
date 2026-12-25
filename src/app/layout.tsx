import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Structure & Zones',
  description: 'Market structure, supply/demand zones and alerts from the MT5 EA',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
