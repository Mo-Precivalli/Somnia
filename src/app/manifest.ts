import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Somnia — Wishlist do Grupo',
    short_name: 'Somnia',
    description:
      'Cantinhos pessoais de desejos para Thiago, Monique, Amanda, Lucas e Rafael.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b1020',
    theme_color: '#6366f1',
    lang: 'pt-BR',
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
