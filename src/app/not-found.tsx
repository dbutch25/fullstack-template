/**
 * app/not-found.tsx
 *
 * Global 404 fallback — shown when notFound() is called outside any
 * route group that has its own not-found.tsx.
 */

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-4 text-center">
      <p className="mb-3 font-mono text-xs font-medium uppercase tracking-widest text-muted-foreground">
        404
      </p>
      <h1 className="mb-3 text-4xl font-bold tracking-tight">
        Page not found
      </h1>
      <p className="mb-8 max-w-[40ch] text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        href="/"
        className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        Go home
      </Link>
    </div>
  );
}
