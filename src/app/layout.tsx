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
  title: 'Compass by Unsaid — AI Career Development Companion',
  description:
    'Try a role, find your honest skill gaps, and prove your readiness with a personalised AI roadmap.',
  icons: {
    icon: '/compass-logo.svg',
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAF8F5] text-[#1C1917] flex flex-col selection:bg-amber-200 selection:text-stone-900">
        {children}
      </body>
    </html>
  );
}
