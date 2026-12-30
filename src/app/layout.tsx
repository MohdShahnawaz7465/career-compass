import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://career-compass-puce-eta.vercel.app'),
  title: 'Compass by Unsaid — AI Career Development Companion',
  description:
    'Try a role, verify honest skill gaps, follow an adaptive AI roadmap, and prove readiness with real GitHub projects.',
  icons: {
    icon: '/compass-logo.svg',
  },
  openGraph: {
    title: 'Compass — AI Career Development Companion',
    description:
      'Test-drive careers, verify honest skill gaps, follow adaptive AI roadmaps, and build project-backed readiness.',
    type: 'website',
    url: 'https://career-compass-puce-eta.vercel.app',
  },
  twitter: {
    card: 'summary',
    title: 'Compass — AI Career Development Companion',
    description:
      'Honest skill-gap diagnostics, adaptive AI roadmaps, and GitHub proof-of-work.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAF8F5] dark:bg-stone-950 text-[#1C1917] dark:text-stone-100 flex flex-col selection:bg-amber-200 selection:text-stone-900">
        {children}
      </body>
    </html>
  );
}
