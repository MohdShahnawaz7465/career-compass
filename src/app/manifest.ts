import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Compass — AI Career Readiness Companion',
    short_name: 'Compass',
    description:
      'Test-drive 13 career tracks, verify honest skill gaps, follow adaptive AI roadmaps, and prove readiness with real GitHub projects.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF8F5',
    theme_color: '#1C1917',
    icons: [
      {
        src: '/compass-logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
