import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Standard Indian currency formatting from integer paise.
 * Examples: ₹2,000 | ₹12,000 | ₹1,30,000 | ₹5,75,000 | ₹16,00,000
 */
export function formatINRFromPaise(paise: number, showDecimals = false): string {
  const safePaise = Number.isFinite(paise) ? paise : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safePaise / 100);
}

/**
 * Readable Indian lakh formatting for larger amounts.
 * Examples:
 * - 13000000 paise (₹1,30,000) -> "₹1.30 lakh"
 * - 57500000 paise (₹5,75,000) -> "₹5.75 lakh"
 * - 160000000 paise (₹16,00,000) -> "₹16 lakh"
 * Amounts below ₹1,00,000 return standard INR format (e.g. "₹25,000").
 */
export function formatINRLakhFromPaise(paise: number): string {
  const safePaise = Number.isFinite(paise) ? paise : 0;
  const rupees = safePaise / 100;
  if (Math.abs(rupees) < 100000) {
    return formatINRFromPaise(safePaise, false);
  }
  const lakhs = rupees / 100000;
  const formatted = Number.isInteger(lakhs)
    ? String(lakhs)
    : lakhs.toFixed(2).replace(/\.?0+$/, (m) => (m === ".00" ? "" : m));
  // Preserve 2 decimals for fractional lakhs like 1.30 lakh
  const display = Number.isInteger(lakhs) ? String(lakhs) : lakhs.toFixed(2);
  void formatted;
  return `₹${display} lakh`;
}

export function formatDateIN(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeIN(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function maskAccountNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 4) return "XXXX";
  const last4 = digits.slice(-4);
  return `XXXX XXXX ${last4}`;
}

export function sanitizeCsvCell(value: string | number): string {
  const str = String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function safeInternalHref(href: string | undefined, fallback = "/home"): string {
  if (!href) return fallback;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  return fallback;
}
