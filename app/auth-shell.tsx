import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Two-column layout for sign-in, sign-up, and password pages. The form sits
 * on the left; from 1024px a product panel fills the right side.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen bg-white text-slate-900 lg:grid-cols-2">
      <div className="flex flex-col px-6 py-10 sm:px-10">
        <Link href="/" className="w-fit text-xl font-bold">
          Sheet<span className="text-green-600">API</span>
        </Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          {children}
        </div>
        <p className="text-center text-xs text-slate-500 lg:text-left">
          <Link href="/privacy" className="hover:text-slate-900">
            Privacy
          </Link>
          <span aria-hidden="true"> · </span>
          <Link href="/terms" className="hover:text-slate-900">
            Terms
          </Link>
          <span aria-hidden="true"> · </span>
          <Link href="/docs" className="hover:text-slate-900">
            Docs
          </Link>
        </p>
      </div>
      <AuthPanel />
    </main>
  );
}

function AuthPanel() {
  return (
    <aside
      aria-label="About SheetAPI"
      className="relative hidden overflow-hidden bg-green-700 px-12 py-16 text-white lg:flex lg:flex-col lg:justify-center"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 size-[32rem] rounded-full bg-green-500/40 blur-3xl"
      />
      <div className="relative max-w-md">
        <p className="font-display text-3xl font-medium leading-tight tracking-tight">
          Your Google Sheet, as a REST API.
        </p>
        <p className="mt-4 text-base leading-7 text-green-50">
          Connect a private spreadsheet, create a key, and read or write rows
          from any app.
        </p>
        <div className="mt-10 overflow-hidden rounded-2xl bg-slate-950/90 shadow-2xl ring-1 ring-white/10">
          <p className="border-b border-white/10 px-4 py-2.5 font-mono text-xs text-slate-300">
            <span className="font-semibold text-green-400">GET</span>{" "}
            /api/v1/team?role=design
          </p>
          <pre className="overflow-x-auto px-4 py-4 font-mono text-xs leading-5 text-slate-200">
            <code>{`[
  {
    "name": "Ada",
    "role": "design",
    "city": "London"
  }
]`}</code>
          </pre>
        </div>
        <ul className="mt-10 space-y-3 text-sm text-green-50">
          {[
            "Sheets stay private: no public links",
            "Read, add, update, and delete rows",
            "Free during beta, no credit card",
          ].map((item) => (
            <li key={item} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded-full bg-white/15 text-xs"
              >
                ✓
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
