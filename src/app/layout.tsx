import type { Metadata, Viewport } from 'next';
import {
  JetBrains_Mono,
  Nunito,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin'],
  variable: '--font-nunito',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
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
    <html
      lang="pt-BR"
      className={`${jakarta.variable} ${playfair.variable} ${spaceGrotesk.variable} ${nunito.variable} ${jetbrainsMono.variable}`}
    >
      <body className={`${jakarta.className} antialiased`}>{children}</body>
    </html>
  );
}
