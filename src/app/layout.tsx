import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Somnia — Vitrine de Desejos do Grupo',
  description:
    'Espaço compartilhado entre Thiago, Monique, Amanda, Lucas e Rafael para guardar desejos, links e surpresas sem spoiler.',
  applicationName: 'Somnia',
  appleWebApp: {
    capable: true,
    title: 'Somnia',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0b1020',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${jakarta.className} antialiased`}>{children}</body>
    </html>
  );
}
