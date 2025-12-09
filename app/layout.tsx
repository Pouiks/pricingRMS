import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PIM - Pricing Center',
  description: 'Centre de gestion des prix et promotions',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}

