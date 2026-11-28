"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

type Sample = { id: string; label: string; code: string };

function samples(endpoint: string): Sample[] {
  return [
    {
      id: "javascript",
      label: "JavaScript",
      code: `const API = "${endpoint}";
const headers = { Authorization: "Bearer YOUR_API_KEY" };

// Read rows that match a filter
const rows = await fetch(\`\${API}?status=in-stock\`, { headers })
  .then((res) => res.json());

// Add a row
await fetch(API, {
  method: "POST",
  headers: { ...headers, "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Notebook", price: "12", status: "in-stock" }),
});`,
    },
    {
      id: "python",
      label: "Python",
      code: `import requests

API = "${endpoint}"
headers = {"Authorization": "Bearer YOUR_API_KEY"}

# Read rows that match a filter
rows = requests.get(API, params={"status": "in-stock"}, headers=headers).json()

# Update every matching row
requests.patch(API, params={"status": "in-stock", "price": "12"},
               json={"status": "sale"}, headers=headers)`,
    },
    {
      id: "curl",
      label: "cURL",
      code: `# Read rows that match a filter
curl "${endpoint}?status=in-stock" \\
  -H "Authorization: Bearer YOUR_API_KEY"

# Delete one row by its sheet row number
curl -X DELETE "${endpoint}?rowNumber=3" \\
  -H "Authorization: Bearer YOUR_API_KEY"`,
    },
  ];
}

/**
 * Tabbed code samples. Arrow keys move between tabs, as the ARIA tabs
 * pattern expects.
 */
export function CodeSamples({ endpoint }: { endpoint: string }) {
  const list = samples(endpoint);
  const [selected, setSelected] = useState(list[0]?.id ?? "");
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = list.find((sample) => sample.id === selected) ?? list[0];

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;

    if (step === 0) {
      return;
    }

    event.preventDefault();
    const next = (index + step + list.length) % list.length;
    setSelected(list[next]?.id ?? selected);
    tabRefs.current[next]?.focus();
  }

  if (!current) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-slate-950 shadow-xl ring-1 ring-slate-900/10">
      <div
        role="tablist"
        aria-label="Code examples"
        className="flex gap-1 overflow-x-auto border-b border-slate-800 px-3 pt-3"
      >
        {list.map((sample, index) => {
          const active = sample.id === current.id;

          return (
            <button
              key={sample.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${sample.id}`}
              aria-selected={active}
              aria-controls={`${baseId}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSelected(sample.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`rounded-t-lg px-4 py-2 text-sm font-medium ${
                active
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {sample.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${current.id}`}
        tabIndex={0}
      >
        <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-6 text-slate-200">
          <code>{current.code}</code>
        </pre>
      </div>
    </div>
  );
}
