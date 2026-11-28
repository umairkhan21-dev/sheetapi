import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CodeSamples } from "@/app/home-sections";
import { SiteFooter, SiteHeader } from "@/app/site-chrome";
import { BETA_NOTICE, PLANS } from "@/lib/plans";
import { SITE_DESCRIPTION, siteOrigin } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "SheetAPI — Turn a Google Sheet into a REST API" },
  description: SITE_DESCRIPTION,
};

const focusClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600";

const primaryClass = `inline-flex rounded-full bg-gradient-to-r from-green-500 to-green-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_15px_-3px_rgb(22_163_74/0.25),0_4px_6px_-4px_rgb(22_163_74/0.25)] hover:from-green-600 hover:to-green-700 ${focusClass}`;

const textLinkClass = `text-sm font-semibold text-slate-900 hover:text-green-700 ${focusClass}`;

const sheet = {
  columns: ["name", "price", "status"],
  rows: [
    ["Notebook", "12", "in-stock"],
    ["Fountain pen", "48", "sold-out"],
    ["Desk lamp", "35", "in-stock"],
  ],
};

const steps = [
  {
    title: "Connect Google",
    body: "Sign in with Google and pick a spreadsheet in Google's own file picker. SheetAPI can open only the files you pick.",
  },
  {
    title: "Choose a worksheet",
    body: "Preview the tab, name your API, and get an endpoint. Row 1 becomes the field names.",
  },
  {
    title: "Create a key and call it",
    body: "Generate an API key and call the endpoint from any website, app, script, or no-code tool.",
  },
];

const features: Array<{ title: string; body: string; icon: ReactNode }> = [
  {
    title: "Full CRUD",
    body: "GET, POST, PUT, PATCH, and DELETE. Read rows, add rows, and change or remove them by row number.",
    icon: <IconArrows />,
  },
  {
    title: "Filters and search",
    body: "Exact matches, contains, starts with, ends with, case-insensitive, and wildcards. Search every column with ?q=.",
    icon: <IconFilter />,
  },
  {
    title: "Update or delete by filter",
    body: "PATCH ?status=pending changes every matching row in one request. Safety limits stop a call from touching the whole sheet.",
    icon: <IconLayers />,
  },
  {
    title: "Every tab in the spreadsheet",
    body: "Each API has its own worksheet. Allow other tabs and reach them at /tabs/{TabName} with the same key.",
    icon: <IconTabs />,
  },
  {
    title: "Private sheets",
    body: "Your sheet is never made public. SheetAPI only asks Google for the files you choose, and nothing else in your Drive.",
    icon: <IconLock />,
  },
  {
    title: "Revocable API keys",
    body: "Create as many keys as you need, see when each was last used, and revoke one without touching the others.",
    icon: <IconKey />,
  },
  {
    title: "Pagination and limits",
    body: "limit and offset on every read. Sheets up to 10,000 rows and 200 columns, with clear errors past that.",
    icon: <IconRows />,
  },
  {
    title: "Built-in playground",
    body: "Try requests, preview the sheet, and copy working examples from the dashboard before you write code.",
    icon: <IconPlay />,
  },
];

const security = [
  "Google access is limited to the files you pick (the drive.file scope).",
  "Google tokens are encrypted at rest with AES-256-GCM.",
  "API keys are stored only as hashes and can be revoked at any time.",
  "Every endpoint is rate limited, and requests need a valid key.",
  "Your rows stay in Google Sheets. SheetAPI does not copy them into its database.",
];

const useCases = [
  {
    title: "Websites and landing pages",
    body: "Show products, team members, or events from a sheet your team already edits.",
  },
  {
    title: "Forms and sign-ups",
    body: "POST form submissions straight into a sheet, then sort and share them in Google Sheets.",
  },
  {
    title: "Internal tools",
    body: "Give a dashboard or a small app a backend without setting up a database.",
  },
  {
    title: "Prototypes and MVPs",
    body: "Ship the first version on a spreadsheet and move to a database when you outgrow it.",
  },
];

const faqs: Array<{ question: string; answer: ReactNode }> = [
  {
    question: "Does my spreadsheet have to be public?",
    answer:
      "No. You connect with your Google account and pick the spreadsheet in Google's file picker. The sheet keeps its normal sharing settings, and only requests with your API key can read it through SheetAPI.",
  },
  {
    question: "Does SheetAPI copy my data?",
    answer:
      "No. Google Sheets stays the source of truth. Each request reads or writes the sheet through Google's API. SheetAPI stores your account, API settings, and key hashes, not your rows.",
  },
  {
    question: "Can I write to the sheet, not just read it?",
    answer:
      "Yes. POST adds a row, PUT and PATCH change rows, and DELETE removes them. You can target one row with ?rowNumber= or every row that matches a filter.",
  },
  {
    question: "How big can my sheet be?",
    answer:
      "Up to 10,000 data rows, 200 columns, and 50,000 characters per cell. Larger sheets return a clear WORKSHEET_TOO_LARGE error instead of partial data.",
  },
  {
    question: "Can I use more than one tab?",
    answer: (
      <>
        Yes. Each API starts with one worksheet. Turn on <em>Allow other tabs</em>{" "}
        for that API and call <code>/tabs/TabName</code> to use any tab in the
        same spreadsheet.
      </>
    ),
  },
  {
    question: "Do you support Excel files?",
    answer:
      "Not yet. If your Excel file is in Google Drive, open it and choose File, then Save as Google Sheets, and connect the new sheet.",
  },
  {
    question: "What does it cost?",
    answer: (
      <>
        SheetAPI is free while it is in beta. See{" "}
        <Link href="/pricing" className="font-medium text-green-700 underline">
          pricing
        </Link>{" "}
        for the plans we are planning.
      </>
    ),
  },
];

export default function Home() {
  const endpoint = `${siteOrigin()}/api/v1/products`;
  const beta = PLANS.find((plan) => plan.id === "beta");

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <SiteHeader />
      <main id="main" className="flex-1">
        {/* Hero */}
        <section className="relative isolate overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_80%_10%,rgb(220_252_231),transparent)]"
          />
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 pt-16 pb-20 sm:px-6 md:pt-24 lg:grid-cols-[1fr_1.05fr] lg:px-8 lg:pb-28">
            <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-white px-3 py-1 text-xs font-semibold text-green-700">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-green-500" />
                Free during beta
              </p>
              <h1 className="mt-6 font-display text-5xl font-medium tracking-tight text-slate-900 sm:text-6xl sm:leading-[1.05]">
                Your Google Sheet,{" "}
                <span className="text-green-600">as a REST API</span>
              </h1>
              <p className="mt-6 text-lg leading-8 text-slate-600">
                Connect a private spreadsheet and get a secure JSON endpoint to
                read, add, update, and delete rows. Build websites, forms, and
                apps without writing a backend.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4 lg:justify-start">
                <Link href="/register" className={primaryClass}>
                  Get started free
                </Link>
                <Link href="/docs" className={textLinkClass}>
                  Read the docs <span aria-hidden="true">→</span>
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-600 lg:justify-start">
                {["No credit card", "Sheets stay private", "Set up in minutes"].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-2">
                      <IconCheck />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>
            <HeroDemo endpoint={endpoint} />
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="scroll-mt-20 border-y border-slate-100 bg-slate-50 px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <SectionHeading
              id="how-heading"
              eyebrow="How it works"
              title="From spreadsheet to endpoint in three steps"
              lede="No server, no database, and no deploy. Your team keeps editing the sheet; your app reads the changes on the next request."
            />
            <ol className="mt-14 grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-green-600 font-display text-sm font-semibold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-base leading-7 text-slate-600">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <SectionHeading
              id="features-heading"
              eyebrow="Features"
              title="Everything a small backend needs"
              lede="A real REST API on top of the spreadsheet you already have."
            />
            <ul className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <li key={feature.title}>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-green-50 text-green-700">
                    {feature.icon}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{feature.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Code */}
        <section
          id="code"
          aria-labelledby="code-heading"
          className="scroll-mt-20 bg-gradient-to-b from-white to-green-50 px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <SectionHeading
                id="code-heading"
                eyebrow="For developers"
                title="Plain HTTP and JSON"
                lede="No SDK to install. Send your key in the Authorization header and use any language or tool that can make a request."
                align="left"
              />
              <ul className="mt-8 space-y-3 text-sm text-slate-700">
                {[
                  "Responses are JSON arrays with your header row as keys.",
                  "CORS is enabled, so browsers can call the API directly.",
                  "Errors share one shape with a stable code and message.",
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <IconCheck />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-8">
                <Link href="/docs" className={textLinkClass}>
                  Read the API reference <span aria-hidden="true">→</span>
                </Link>
              </p>
            </div>
            <CodeSamples endpoint={endpoint} />
          </div>
        </section>

        {/* Security */}
        <section
          id="security"
          aria-labelledby="security-heading"
          className="scroll-mt-20 bg-slate-950 px-4 py-20 text-white sm:px-6 sm:py-28 lg:px-8"
        >
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-green-400">Security</p>
              <h2
                id="security-heading"
                className="mt-3 font-display text-4xl font-medium tracking-tight sm:text-5xl"
              >
                Your data stays yours
              </h2>
              <p className="mt-5 text-base leading-7 text-slate-300">
                SheetAPI asks Google for the narrowest access it can, keeps
                secrets encrypted or hashed, and never turns your sheet into a
                public link.
              </p>
            </div>
            <ul className="space-y-4">
              {security.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-200"
                >
                  <span className="text-green-400">
                    <IconShield />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Use cases */}
        <section
          aria-labelledby="uses-heading"
          className="px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <SectionHeading
              id="uses-heading"
              eyebrow="Use cases"
              title="What people build with it"
            />
            <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {useCases.map((useCase) => (
                <li
                  key={useCase.title}
                  className="rounded-2xl border border-slate-200 p-6"
                >
                  <h3 className="text-base font-semibold text-slate-900">{useCase.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{useCase.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Pricing teaser */}
        {beta ? (
          <section
            aria-labelledby="pricing-heading"
            className="px-4 pb-20 sm:px-6 sm:pb-28 lg:px-8"
          >
            <div className="mx-auto grid max-w-7xl items-center gap-10 rounded-3xl bg-green-50 p-8 ring-1 ring-green-100 sm:p-12 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="text-sm font-semibold text-green-700">Pricing</p>
                <h2
                  id="pricing-heading"
                  className="mt-3 font-display text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl"
                >
                  Free while we are in beta
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-600">{BETA_NOTICE}</p>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <Link href={beta.cta.href} className={primaryClass}>
                    {beta.cta.label}
                  </Link>
                  <Link href="/pricing" className={textLinkClass}>
                    See all plans <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
              <ul className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2 lg:grid-cols-1">
                {beta.features.slice(0, 5).map((feature) => (
                  <li key={feature} className="flex gap-3">
                    <IconCheck />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {/* FAQ */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="scroll-mt-20 border-t border-slate-100 px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
        >
          <div className="mx-auto max-w-3xl">
            <SectionHeading id="faq-heading" eyebrow="FAQ" title="Questions, answered" />
            <div className="mt-12 divide-y divide-slate-200 border-y border-slate-200">
              {faqs.map((faq) => (
                <details key={faq.question} className="group py-5">
                  <summary
                    className={`flex cursor-pointer list-none items-center justify-between gap-6 text-base font-semibold text-slate-900 [&::-webkit-details-marker]:hidden ${focusClass}`}
                  >
                    {faq.question}
                    <span
                      aria-hidden="true"
                      className="text-xl leading-none text-green-600 transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-base leading-7 text-slate-600">{faq.answer}</p>
                </details>
              ))}
            </div>
            <p className="mt-8 text-center text-sm text-slate-600">
              More detail is in the{" "}
              <Link href="/docs" className="font-medium text-green-700 underline">
                documentation
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Close */}
        <section className="bg-green-700 px-4 py-20 text-center text-white sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-2xl">
            <h2 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">
              Your backend is already in a spreadsheet
            </h2>
            <p className="mt-4 text-base leading-7 text-green-50">
              Create a free account, connect Google, and make your first request
              in a few minutes.
            </p>
            <Link
              href="/register"
              className={`mt-8 inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-green-50 ${focusClass}`}
            >
              Get started free
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function SectionHeading({
  id,
  eyebrow,
  title,
  lede,
  align = "center",
}: {
  id: string;
  eyebrow: string;
  title: string;
  lede?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      <p className="text-sm font-semibold text-green-700">{eyebrow}</p>
      <h2
        id={id}
        className="mt-3 font-display text-4xl font-medium tracking-tight text-slate-900 sm:text-5xl"
      >
        {title}
      </h2>
      {lede ? <p className="mt-5 text-base leading-7 text-slate-600">{lede}</p> : null}
    </div>
  );
}

function HeroDemo({ endpoint }: { endpoint: string }) {
  const json = JSON.stringify(
    sheet.rows
      .filter((row) => row[2] === "in-stock")
      .map((row) => Object.fromEntries(sheet.columns.map((column, i) => [column, row[i]]))),
    null,
    2,
  );

  return (
    <figure className="relative mx-auto w-full max-w-xl lg:max-w-none">
      <figcaption className="sr-only">
        A spreadsheet with three products, and the JSON the API returns for
        the rows whose status is in-stock.
      </figcaption>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-slate-300" />
          <span aria-hidden="true" className="size-2.5 rounded-full bg-slate-300" />
          <span aria-hidden="true" className="size-2.5 rounded-full bg-slate-300" />
          <p className="ml-2 text-xs font-medium text-slate-600">Products · Google Sheets</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[22rem] border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs text-slate-500">
                <td className="w-9 border-r border-b border-slate-200" />
                {["A", "B", "C"].map((letter) => (
                  <td
                    key={letter}
                    className="border-r border-b border-slate-200 px-3 py-1 text-center last:border-r-0"
                  >
                    {letter}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="border-r border-b border-slate-200 bg-slate-50 px-2 py-2 text-center text-xs text-slate-500">
                  1
                </td>
                {sheet.columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="border-r border-b border-slate-200 px-3 py-2 text-left font-semibold text-slate-900 last:border-r-0"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((row, index) => {
                const match = row[2] === "in-stock";

                return (
                  <tr key={row[0]} className={match ? "bg-green-50/70" : undefined}>
                    <td className="border-r border-b border-slate-200 bg-slate-50 px-2 py-2 text-center text-xs text-slate-500">
                      {index + 2}
                    </td>
                    {row.map((cell, cellIndex) => (
                      <td
                        key={`${row[0]}-${cellIndex}`}
                        className="border-r border-b border-slate-200 px-3 py-2 text-slate-700 last:border-r-0"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="relative mt-4 ml-auto w-[94%] overflow-hidden rounded-2xl bg-slate-950 shadow-2xl ring-1 ring-slate-900/10">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-800 px-4 py-3 font-mono text-xs">
          <span className="rounded bg-green-500/15 px-1.5 py-0.5 font-semibold text-green-400">
            GET
          </span>
          <span className="min-w-0 break-all text-slate-300">{endpoint}?status=in-stock</span>
          <span className="ml-auto text-green-400">200 OK</span>
        </div>
        <pre className="overflow-x-auto px-4 py-4 font-mono text-xs leading-5 text-slate-200">
          <code>{json}</code>
        </pre>
      </div>
    </figure>
  );
}

/* Icons: 20px strokes that inherit currentColor. Decorative only. */

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0"
    >
      {children}
    </svg>
  );
}

function IconCheck() {
  return (
    <span className="text-green-600">
      <Icon>
        <path d="m5 12 4.5 4.5L19 7" />
      </Icon>
    </span>
  );
}

function IconArrows() {
  return (
    <Icon>
      <path d="M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7" />
    </Icon>
  );
}

function IconFilter() {
  return (
    <Icon>
      <path d="M3 5h18l-7 8v6l-4-2v-4z" />
    </Icon>
  );
}

function IconLayers() {
  return (
    <Icon>
      <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5" />
    </Icon>
  );
}

function IconTabs() {
  return (
    <Icon>
      <path d="M3 7h6l2 2h10v10H3zM3 7V5h6l2 2" />
    </Icon>
  );
}

function IconLock() {
  return (
    <Icon>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </Icon>
  );
}

function IconKey() {
  return (
    <Icon>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9M17 6l3 3M15 8l2 2" />
    </Icon>
  );
}

function IconRows() {
  return (
    <Icon>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M3 14h18M9 9v11" />
    </Icon>
  );
}

function IconPlay() {
  return (
    <Icon>
      <path d="M7 4v16l13-8z" />
    </Icon>
  );
}

function IconShield() {
  return (
    <Icon>
      <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </Icon>
  );
}
