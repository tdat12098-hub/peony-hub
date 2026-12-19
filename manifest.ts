import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Peony Study Hub',
    short_name: 'Peony',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf5e6',
    theme_color: '#9caf88',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
