import { getAppUrl } from "@/lib/email";

/**
 * The origin shown in marketing pages and code samples. Uses APP_URL when it
 * is valid, so examples show the real host. Falls back to a placeholder
 * instead of failing, because marketing pages can render at build time
 * before APP_URL is set.
 */
export function siteOrigin() {
  try {
    return getAppUrl();
  } catch {
    return "https://your-domain.com";
  }
}

export const SITE_NAME = "SheetAPI";
export const SITE_TAGLINE = "Turn a Google Sheet into a REST API.";
export const SITE_DESCRIPTION =
  "Connect a private Google Sheet and read, add, update, and delete its rows through a secure JSON REST API. No backend to build.";
