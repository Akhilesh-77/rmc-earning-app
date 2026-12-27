import crypto from "crypto";

/**
 * Generates a short-lived signed ImageKit URL for private/gated campaign media.
 * SERVER ONLY: requires IMAGEKIT_PRIVATE_KEY.
 */
export function signImageKitUrl(
  path: string,
  expiresInSeconds = 300
): { url: string; signed: boolean } {
  const endpoint = (
    process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT ||
    "https://ik.imagekit.io/zwh8qb9f7"
  ).replace(/\/$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

  if (!privateKey) {
    return { url: `${endpoint}${cleanPath}`, signed: false };
  }

  const expiry = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const toSign = `${cleanPath}${expiry}`;
  const signature = crypto
    .createHmac("sha1", privateKey)
    .update(toSign)
    .digest("hex");

  return {
    url: `${endpoint}${cleanPath}?ik-t=${expiry}&ik-s=${signature}`,
    signed: true,
  };
}
