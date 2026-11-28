"use client";

import Link from "next/link";

/**
 * Shown when a page throws while rendering. The error itself is not shown,
 * because it can contain server details. retry() re-fetches and re-renders
 * the segment (Next.js 16.2+).
 */
export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center bg-white px-4 py-24 text-center text-slate-900 sm:px-6"
    >
      <Link href="/" className="text-xl font-bold">
        Sheet<span className="text-green-600">API</span>
      </Link>
      <h1 className="mt-10 font-display text-4xl font-medium tracking-tight sm:text-5xl">
        Something went wrong
      </h1>
      <p className="mt-4 text-base leading-7 text-slate-600">
        This page could not be loaded. Try again, and if it keeps happening,
        come back in a few minutes.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-full bg-gradient-to-r from-green-500 to-green-600 px-6 py-3 text-sm font-semibold text-white hover:from-green-600 hover:to-green-700"
        >
          Try again
        </button>
        <Link href="/" className="text-sm font-semibold text-slate-900 hover:text-green-700">
          Go to the homepage
        </Link>
      </div>
    </main>
  );
}
