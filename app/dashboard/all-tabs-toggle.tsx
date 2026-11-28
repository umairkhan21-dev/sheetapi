"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { readErrorMessage } from "@/app/dashboard/save-spreadsheet-selection";
import { Notice, secondaryButtonClass } from "@/app/dashboard/ui";

/**
 * Turns /api/v1/{slug}/tabs/{tab} on or off for one API. Off by default, so
 * an API key only reaches the worksheet the owner chose.
 */
export function AllTabsToggle({
  apiId,
  slug,
  worksheetName,
  allowAllTabs: initial,
}: {
  apiId: number;
  slug: string;
  worksheetName: string;
  allowAllTabs: boolean;
}) {
  const router = useRouter();
  const [allowAllTabs, setAllowAllTabs] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    if (pending) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/apis/${apiId}`, {
        method: "PATCH",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowAllTabs: !allowAllTabs }),
      });
      const payload: unknown = await response.json().catch(() => null);
      const next = readAllowAllTabs(payload);

      if (!response.ok || next === null) {
        setError(
          readErrorMessage(payload) ?? "The setting could not be saved. Try again.",
        );
        return;
      }

      setAllowAllTabs(next);
      router.refresh();
    } catch {
      setError("The setting could not be saved. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <p>
        {allowAllTabs ? (
          <>
            On. Any tab in this spreadsheet can be read and changed at{" "}
            <span className="break-all font-mono text-xs">
              /api/v1/{slug}/tabs/&#123;TabName&#125;
            </span>
            .
          </>
        ) : (
          <>Off. API keys can only reach the {worksheetName} worksheet.</>
        )}
      </p>
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={pending}
        aria-busy={pending}
        aria-pressed={allowAllTabs}
        className={secondaryButtonClass}
      >
        {pending
          ? "Saving…"
          : allowAllTabs
            ? "Turn off other tabs"
            : "Allow other tabs"}
      </button>
      {error ? <Notice tone="error">{error}</Notice> : null}
    </div>
  );
}

function readAllowAllTabs(payload: unknown) {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  const api = (payload as { success?: unknown; api?: unknown }).api;

  if (typeof api !== "object" || api === null) {
    return null;
  }

  const value = (api as { allowAllTabs?: unknown }).allowAllTabs;
  return typeof value === "boolean" ? value : null;
}
