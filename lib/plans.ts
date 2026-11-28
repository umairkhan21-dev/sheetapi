/**
 * Plans shown on /pricing and on the homepage.
 *
 * OWNER: these are placeholders. Nothing here is billed or enforced yet:
 * there is no payment integration, and the only enforced limit is the
 * public API rate limit (120 requests per minute per key in production).
 * Set real prices and limits here before launch, and enforce them in code
 * before charging for them.
 */
export type Plan = {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: { label: string; href: string };
  available: boolean;
  featured?: boolean;
};

export const BETA_NOTICE =
  "SheetAPI is in beta. Every account gets the Beta plan for free. Paid plans are planned and are not billed yet.";

export const PLANS: Plan[] = [
  {
    id: "beta",
    name: "Beta",
    price: "$0",
    period: "while in beta",
    description: "Everything SheetAPI does today, free while we build.",
    features: [
      "Unlimited APIs during beta",
      "Read, add, update, and delete rows",
      "Filters, search, and pagination",
      "Update or delete by filter",
      "Multiple tabs per spreadsheet",
      "Revocable API keys",
      "120 requests per minute per key",
    ],
    cta: { label: "Create free account", href: "/register" },
    available: true,
    featured: true,
  },
  {
    id: "starter",
    name: "Starter",
    price: "$9",
    period: "per month",
    description: "For side projects and small sites.",
    features: [
      "5 APIs",
      "25,000 requests per month",
      "Everything in Beta",
      "Email support",
    ],
    cta: { label: "Coming soon", href: "/register" },
    available: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$29",
    period: "per month",
    description: "For apps in production.",
    features: [
      "25 APIs",
      "250,000 requests per month",
      "Usage history and request logs",
      "Read-only and method controls",
      "Priority support",
    ],
    cta: { label: "Coming soon", href: "/register" },
    available: false,
  },
  {
    id: "business",
    name: "Business",
    price: "$79",
    period: "per month",
    description: "For teams and higher traffic.",
    features: [
      "Unlimited APIs",
      "1,000,000 requests per month",
      "Team members",
      "Allowed domains",
      "Response caching",
    ],
    cta: { label: "Coming soon", href: "/register" },
    available: false,
  },
];
