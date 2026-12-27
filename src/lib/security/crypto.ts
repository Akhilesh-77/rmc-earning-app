import crypto from "crypto";

export function generateNumericOtp(digits = 6): string {
  const max = 10 ** digits;
  const num = crypto.randomInt(0, max);
  return String(num).padStart(digits, "0");
}

function getOtpSecret(): string {
  const secret = process.env.OTP_HASH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("OTP_HASH_SECRET must be configured in production.");
  }
  return "rmc-dev-only-otp-pepper-do-not-use-in-prod";
}

export function hashOtp(email: string, otp: string): string {
  const normalized = email.trim().toLowerCase();
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`${normalized}:${otp}`)
    .digest("hex");
}

export function sha256Hex(content: string): string {
  return crypto.createHash("sha256").update(content, "utf8").digest("hex");
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getIpPrefix(ip: string | null | undefined): string {
  if (!ip) return "unknown";
  const first = ip.split(",")[0]?.trim() || "unknown";
  if (first.includes(".")) {
    const parts = first.split(".");
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.${parts[2]}.0` : "ipv4";
  }
  if (first.includes(":")) {
    return `${first.split(":").slice(0, 3).join(":")}::`;
  }
  return "unknown";
}

// Simple in-memory rate limiter for dev / single-instance protection.
// Replace with Redis / Upstash rate limiter in multi-instance production deployments.
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now >= current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (current.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }
  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
