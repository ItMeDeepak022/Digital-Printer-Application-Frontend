import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <div className="text-xs font-mono uppercase tracking-widest text-copper font-semibold">
        404 · PAGE NOT FOUND
      </div>
      <h1 className="text-3xl font-normal tracking-tight">
        Outside the{' '}
        <span className="editorial-accent text-forest text-4xl">printable lines.</span>
      </h1>
      <p className="text-sm text-ink-muted">
        The page you are looking for does not exist or has moved. Return to the 6-division hub or open the Print Studio.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-obsidian text-white text-xs font-semibold hover:bg-forest transition-colors"
        >
          Back to Product Hub
        </Link>
        <Link
          href="/studio"
          className="px-5 py-2.5 rounded-xl border border-stone-300 bg-white text-xs font-semibold hover:border-ink transition-colors"
        >
          Open Print Studio
        </Link>
      </div>
    </div>
  );
}
