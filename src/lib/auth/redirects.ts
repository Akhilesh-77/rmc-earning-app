export const PRODUCTION_APP_URL = "https://rmcearningapp.vercel.app";

/**
 * Resolves the canonical application origin safely.
 * - Production builds NEVER return localhost/127.0.0.1.
 * - Local `next dev` uses localhost so local development keeps working.
 */
export function getBrowserAppOrigin(): string {
  const isDev = process.env.NODE_ENV === "development";
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (typeof window !== "undefined" && window.location?.origin) {
    const isLocalHost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isLocalHost || isDev) {
      return window.location.origin.replace(/\/$/, "");
    }
  }

  if (envUrl && !(envUrl.includes("localhost") && !isDev)) {
    return envUrl.replace(/\/$/, "");
  }

  return PRODUCTION_APP_URL;
}

export function getServerAppOrigin(request: Request): string {
  const isDev = process.env.NODE_ENV === "development";
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (envUrl && !(envUrl.includes("localhost") && !isDev)) {
    return envUrl.replace(/\/$/, "");
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) {
    const cleanHost = forwardedHost.split(",")[0]?.trim();
    if (cleanHost && /^[a-z0-9.-]+(:\d+)?$/i.test(cleanHost)) {
      const isLocalHost =
        cleanHost.startsWith("localhost") || cleanHost.startsWith("127.0.0.1");
      if (!isLocalHost || isDev) {
        const proto = isLocalHost ? "http" : "https";
        return `${proto}://${cleanHost}`;
      }
    }
  }

  const url = new URL(request.url);
  if (isDev) return url.origin;
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    return PRODUCTION_APP_URL;
  }
  return url.origin;
}

/**
 * Exact OAuth callback URL without query parameters so Supabase exact-match
 * Redirect URLs allowlists never silently fall back to Site URL (localhost).
 */
export function getOAuthCallbackUrl(): string {
  return `${getBrowserAppOrigin()}/auth/callback`;
}

/**
 * Prevents open redirects. Only allows relative paths starting with a single "/".
 */
export function safeRedirectPath(
  path: string | null | undefined,
  fallback = "/home"
): string {
  if (!path) return fallback;
  const trimmed = path.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}
