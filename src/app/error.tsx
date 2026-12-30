'use client';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
        <h1 className="text-xl font-bold text-stone-900">Something went wrong</h1>
        <p className="text-sm text-stone-600">
          {error.message || 'An unexpected error occurred while rendering Compass.'}
        </p>
        <button
          type="button"
          onClick={reset}
          className="px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 cursor-pointer"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
