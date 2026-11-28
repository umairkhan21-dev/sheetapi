import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/site-chrome";
import { BETA_NOTICE, PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "SheetAPI is free during beta. See the plans we are planning for Google Sheets REST APIs.",
};

const focusClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600";

const pricingFaqs = [
  {
    question: "Is the beta really free?",
    answer:
      "Yes. There is no payment integration yet, so nothing can be charged. Every account gets the Beta plan.",
  },
  {
    question: "What happens when paid plans launch?",
    answer:
      "Plans, prices, and limits will be announced before anything changes. Existing APIs will keep working while you choose a plan.",
  },
  {
    question: "Which limits apply today?",
    answer:
      "In production each API key can make 120 requests per minute. Each worksheet can have up to 10,000 data rows and 200 columns. Google's own Sheets API quotas also apply.",
  },
  {
    question: "Do I need a credit card to start?",
    answer: "No. Create an account with an email and password.",
  },
];

export default function PricingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <SiteHeader />
      <main id="main" className="flex-1">
        <section className="px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-24 lg:px-8">
          <p className="text-sm font-semibold text-green-700">Pricing</p>
          <h1 className="mx-auto mt-3 max-w-3xl font-display text-5xl font-medium tracking-tight sm:text-6xl">
            Simple plans that grow with you
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Start free today. Paid plans are on the way for higher limits and
            team features.
          </p>
          <p
            role="note"
            className="mx-auto mt-8 max-w-2xl rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm leading-6 text-green-900"
          >
            {BETA_NOTICE}
          </p>
        </section>

        <section aria-label="Plans" className="px-4 pb-20 sm:px-6 sm:pb-28 lg:px-8">
          <ul className="mx-auto grid max-w-7xl gap-6 md:grid-cols-2 xl:grid-cols-4">
            {PLANS.map((plan) => (
              <li
                key={plan.id}
                className={`flex flex-col rounded-3xl p-6 sm:p-8 ${
                  plan.featured
                    ? "bg-slate-950 text-white shadow-xl ring-1 ring-slate-900"
                    : "border border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-medium">{plan.name}</h2>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      plan.available
                        ? "bg-green-500/15 text-green-400"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {plan.available ? "Available now" : "Planned"}
                  </span>
                </div>
                <p
                  className={`mt-2 text-sm leading-6 ${
                    plan.featured ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  {plan.description}
                </p>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-medium tracking-tight">
                    {plan.price}
                  </span>
                  <span
                    className={`text-sm ${plan.featured ? "text-slate-300" : "text-slate-500"}`}
                  >
                    {plan.period}
                  </span>
                </p>
                {plan.available ? (
                  <Link
                    href={plan.cta.href}
                    className={`mt-6 inline-flex justify-center rounded-full bg-gradient-to-r from-green-500 to-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-green-600 hover:to-green-700 ${focusClass}`}
                  >
                    {plan.cta.label}
                  </Link>
                ) : (
                  <p
                    aria-disabled="true"
                    className="mt-6 rounded-full border border-slate-200 px-5 py-2.5 text-center text-sm font-semibold text-slate-500"
                  >
                    {plan.cta.label}
                  </p>
                )}
                <ul
                  className={`mt-8 space-y-3 text-sm leading-6 ${
                    plan.featured ? "text-slate-200" : "text-slate-700"
                  }`}
                >
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-3">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mt-0.5 size-5 shrink-0 text-green-500"
                      >
                        <path d="m5 12 4.5 4.5L19 7" />
                      </svg>
                      {feature}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="pricing-faq-heading"
          className="border-t border-slate-100 px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
        >
          <div className="mx-auto max-w-3xl">
            <h2
              id="pricing-faq-heading"
              className="text-center font-display text-4xl font-medium tracking-tight"
            >
              Pricing questions
            </h2>
            <dl className="mt-12 space-y-8">
              {pricingFaqs.map((faq) => (
                <div key={faq.question}>
                  <dt className="text-base font-semibold text-slate-900">{faq.question}</dt>
                  <dd className="mt-2 text-base leading-7 text-slate-600">{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
