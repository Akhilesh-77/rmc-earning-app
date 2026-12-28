import { z } from "zod";

/** Normalises an Indian mobile number to strict 10 digits or null if invalid. */
export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(ten) ? ten : null;
}

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.");

export const otpRequestSchema = z.object({
  email: emailSchema,
});

export const otpVerifySchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code."),
});

export const consentAcceptanceSchema = z.object({
  acceptUserAgreement: z.literal(true, {
    errorMap: () => ({ message: "Please accept the User Agreement." }),
  }),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "Please accept the Terms & Conditions." }),
  }),
  acceptPrivacy: z.literal(true, {
    errorMap: () => ({ message: "Please accept the Privacy Policy." }),
  }),
  userAgreementVersion: z.string().min(1),
  termsVersion: z.string().min(1),
  privacyVersion: z.string().min(1),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80),
  phoneOptional: z
    .string()
    .trim()
    .regex(/^$|^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.")
    .optional(),
});

export const completeProfileSchema = z.object({
  firstName: z.string().trim().min(2, "Enter your first name.").max(50),
  lastName: z.string().trim().max(50).optional().or(z.literal("")),
  mobile: z.string().trim().min(10, "Enter a valid 10-digit Indian mobile number."),
  language: z.enum(["en", "hi", "ta", "te", "mr", "kn"]).default("en"),
  accountHolderName: z
    .string()
    .trim()
    .min(2, "Enter the bank account holder name.")
    .max(100),
  bankName: z.string().trim().min(2, "Enter your bank name.").max(100),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{9,18}$/, "Enter a valid bank account number (9–18 digits)."),
  ifscCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC code (e.g. HDFC0001234)."),
  upiId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/, "Enter a valid UPI ID (e.g. name@bank).")
    .optional()
    .or(z.literal("")),
  acceptAgreement: z.literal(true, {
    errorMap: () => ({
      message: "Please accept the User Agreement and Privacy Policy to continue.",
    }),
  }),
});

export const bankAccountSchema = z.object({
  accountHolderName: z.string().trim().min(2).max(100),
  bankName: z.string().trim().min(2).max(100),
  ifscCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC code."),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{9,18}$/, "Enter a valid account number (9–18 digits)."),
  upiId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/, "Enter a valid UPI ID (e.g. name@bank).")
    .optional()
    .or(z.literal("")),
});

export const kycSubmissionSchema = z.object({
  documentType: z.enum(["pan", "aadhaar_masked", "passport", "voter_id"]),
  maskedDocumentRef: z
    .string()
    .trim()
    .min(4, "Provide the last 4 characters or masked reference.")
    .max(24),
  submissionNotes: z.string().trim().max(400).optional(),
});

export const withdrawalRequestSchema = z.object({
  bankAccountId: z.string().min(1, "Select a verified bank account."),
  amountPaise: z
    .number()
    .int()
    .positive("Enter an amount greater than zero.")
    .max(50000000, "Amount exceeds single request limit."),
  idempotencyKey: z.string().min(8).max(128),
});

export const rewardCompletionSchema = z.object({
  campaignId: z.string().min(1),
  taskId: z.string().min(1).optional(),
  watchedSeconds: z.number().int().min(0).max(600),
  idempotencyKey: z.string().min(8).max(128),
});

export const supportTicketSchema = z.object({
  contactEmail: emailSchema,
  category: z.enum([
    "general",
    "account",
    "watch_reward",
    "membership",
    "payment",
    "withdrawal",
    "kyc",
    "legal",
  ]),
  subject: z.string().trim().min(4, "Enter a short subject.").max(120),
  message: z.string().trim().min(10, "Describe your issue in a few words.").max(2000),
});

export const sandboxPaymentIntentSchema = z.object({
  purpose: z.enum(["membership", "coin_purchase"]),
  amountPaise: z.number().int().positive().max(200000000),
  planId: z.string().optional(),
  idempotencyKey: z.string().min(8).max(128),
});

export const announcementAdminSchema = z.object({
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(5).max(200),
  body: z.string().trim().min(5).max(4000),
  priority: z.enum(["normal", "important", "urgent"]),
  requiresAcknowledgement: z.boolean().default(false),
  status: z.enum(["draft", "active", "archived"]).default("draft"),
});

export const campaignAdminSchema = z.object({
  sponsorName: z.string().trim().min(2).max(100),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(1000),
  category: z.string().trim().min(2).max(60),
  rewardPerCompletionPaise: z.number().int().min(0).max(1000000),
  totalBudgetPaise: z.number().int().min(0).max(1000000000),
  maxRewardsPerUser: z.number().int().min(1).max(100).default(1),
  status: z.enum(["draft", "active", "paused", "ended", "archived"]).default("draft"),
  isFunded: z.boolean().default(false),
});
