import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">404</p>
        <h1 className="text-2xl font-bold text-stone-900">Page not found</h1>
        <p className="text-sm text-stone-600">
          The page you&apos;re looking for doesn&apos;t exist. Head back to Compass to continue your roadmap.
        </p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800"
        >
          Back to Compass
        </Link>
      </div>
    </div>
  );
}
