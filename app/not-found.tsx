import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/site-chrome";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you were looking for does not exist.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-24 text-center sm:px-6"
      >
        <p className="font-display text-sm font-semibold text-green-700">404</p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight sm:text-5xl">
          This page could not be found
        </h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          The link may be broken, or the page may have moved. If you were
          calling the API, check the endpoint path in your dashboard.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
          <Link
            href="/"
            className="rounded-full bg-gradient-to-r from-green-500 to-green-600 px-6 py-3 text-sm font-semibold text-white hover:from-green-600 hover:to-green-700"
          >
            Go to the homepage
          </Link>
          <Link href="/docs" className="text-sm font-semibold text-slate-900 hover:text-green-700">
            Read the docs <span aria-hidden="true">→</span>
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
