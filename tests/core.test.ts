import assert from "node:assert/strict";
import test from "node:test";
import {
  ACCOUNT_ICON_ASSETS,
  BRAND_ASSETS,
  EARNINGS_ICON_ASSETS,
  HOME_SHORTCUT_ASSETS,
  LEVEL_BADGE_ASSETS,
  NAVBAR_ICON_ASSETS,
  SAMPLE_PORTRAITS,
  WATCH_ASSETS,
} from "../src/config/assets.ts";
import {
  getIllustrativeLevelMetrics,
  PROPOSED_MEMBERSHIP_PLANS,
} from "../src/config/membership-plans.ts";
import { BOTTOM_NAV_ITEMS } from "../src/config/site.ts";
import crypto from "node:crypto";
import {
  verifyPhonePeCallbackSignature,
  verifyRazorpayPaymentSignature,
  verifyWebhookSignature,
} from "../src/lib/payments/adapter.ts";
import { getWithdrawalWindowStatus } from "../src/lib/wallet/withdrawal-window.ts";
import { getServerAppOrigin, safeRedirectPath } from "../src/lib/auth/redirects.ts";
import { isOfficialAdminEmail } from "../src/lib/auth/session.ts";
import { LEGAL_DOCUMENTS } from "../src/config/legal-docs.ts";
import {
  formatINRFromPaise,
  formatINRLakhFromPaise,
  maskAccountNumber,
  safeInternalHref,
  sanitizeCsvCell,
} from "../src/lib/utils.ts";
import { PREVIEW_PROFILE, PREVIEW_ANNOUNCEMENTS } from "../src/lib/demo/data.ts";
import {
  pickNextUnseenPreviewCampaign,
  validateWatchRequirement,
} from "../src/lib/rewards/engine.ts";
import { translate } from "../src/lib/i18n/translations.ts";
import {
  bankAccountSchema,
  completeProfileSchema,
  consentAcceptanceSchema,
  normalizeIndianMobile,
  otpVerifySchema,
} from "../src/lib/validation/schemas.ts";

test("asset registry preserves exact supplied counts and special URLs", () => {
  assert.equal(Object.keys(LEVEL_BADGE_ASSETS).length, 14);
  assert.equal(Object.keys(ACCOUNT_ICON_ASSETS).length, 24);
  assert.equal(Object.keys(EARNINGS_ICON_ASSETS).length, 12);
  assert.equal(Object.keys(NAVBAR_ICON_ASSETS).length, 5);
  assert.equal(Object.keys(HOME_SHORTCUT_ASSETS).length, 10);
  assert.equal(SAMPLE_PORTRAITS.length, 8);
  assert.ok(BRAND_ASSETS.logoMain.includes("rmc%20logo.png"));
  assert.ok(
    WATCH_ASSETS.earningBadge.includes("earnings%20icon%20in%20watch%20page.png")
  );
  assert.equal(
    ACCOUNT_ICON_ASSETS.membership,
    "https://ik.imagekit.io/zwh8qb9f7/Membership%20%20profile%20page%20icon.png"
  );
});

test("all 14 membership plans match exact amounts, videos/day, reward/video, and illustrative math", () => {
  const expected: Array<[string, number, number, number, number]> = [
    ["L1", 200000, 6, 1000, 6000],
    ["L2", 600000, 10, 2000, 20000],
    ["L3", 1200000, 15, 3000, 45000],
    ["L4", 2500000, 20, 5000, 100000],
    ["L5", 5000000, 25, 8000, 200000],
    ["L6", 8500000, 30, 12000, 360000],
    ["L7", 13000000, 35, 16000, 560000],
    ["L8", 19000000, 40, 20000, 800000],
    ["L9", 27500000, 45, 25000, 1125000],
    ["L10", 40000000, 50, 32000, 1600000],
    ["L11", 57500000, 55, 42000, 2310000],
    ["L12", 80000000, 60, 55000, 3300000],
    ["L13", 115000000, 70, 70000, 4900000],
    ["L14", 160000000, 80, 90000, 7200000],
  ];

  assert.equal(PROPOSED_MEMBERSHIP_PLANS.length, 14);
  for (let i = 0; i < expected.length; i += 1) {
    const [id, price, vpd, rpv, daily] = expected[i];
    const plan = PROPOSED_MEMBERSHIP_PLANS[i];
    assert.equal(plan.id, id);
    assert.equal(plan.proposedPricePaise, price);
    assert.equal(plan.maxQuantityPerUser, 6);
    assert.equal(plan.status, "draft");
    const m = getIllustrativeLevelMetrics(plan);
    assert.ok(m);
    assert.equal(m.videosPerDay, vpd);
    assert.equal(m.rewardPerVideoPaise, rpv);
    assert.equal(m.dailyMaxPaise, daily);
    assert.equal(m.monthlyMaxPaise, daily * 30);
    assert.equal(m.annualMaxPaise, daily * 365);
  }
});

test("bottom navigation uses plural Levels label and webhook rejects unsigned requests", () => {
  const levelsTab = BOTTOM_NAV_ITEMS.find((item) => item.id === "level");
  assert.equal(levelsTab?.label, "Levels");
  assert.equal(translate("en", "nav.level"), "Levels");
  assert.equal(verifyWebhookSignature('{"ok":true}', null), false);
});

test("OAuth redirect origin never falls back to localhost in production and blocks open redirects", () => {
  const prevEnv = process.env.NODE_ENV;
  const prevAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.NEXT_PUBLIC_APP_URL;
    const req = new Request("http://localhost:3000/auth/callback");
    assert.equal(getServerAppOrigin(req), "https://rmcearningapp.vercel.app");

    const fwdReq = new Request("http://localhost:3000/auth/callback", {
      headers: { "x-forwarded-host": "rmcearningapp.vercel.app" },
    });
    assert.equal(getServerAppOrigin(fwdReq), "https://rmcearningapp.vercel.app");
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    if (prevAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = prevAppUrl;
  }

  assert.equal(safeRedirectPath("/admin"), "/admin");
  assert.equal(safeRedirectPath("https://evil.example"), "/home");
  assert.equal(safeRedirectPath("//evil.example"), "/home");
  assert.equal(safeRedirectPath("http://localhost:3000/home"), "/home");
});

test("official RMC admin email requires verified email flag and handles Gmail dot equivalence", () => {
  assert.equal(isOfficialAdminEmail("support.rmc26@gmail.com", true), true);
  assert.equal(isOfficialAdminEmail("supportrmc26@gmail.com", true), true);
  assert.equal(isOfficialAdminEmail("Support.RMC26@googlemail.com", true), true);
  assert.equal(isOfficialAdminEmail("supportrmc26@gmail.com", false), false);
  assert.equal(isOfficialAdminEmail("support.rmc26@gmail.com", false), false);
  assert.equal(isOfficialAdminEmail("random.user@gmail.com", true), false);
});

test("withdrawal window enforces Monday–Friday 9:00 AM–6:00 PM IST (Asia/Kolkata)", () => {
  // Monday 10:00 IST = 04:30 UTC
  assert.equal(getWithdrawalWindowStatus(new Date("2026-12-28T04:30:00Z")).isOpen, true);
  // Wednesday 08:59 IST = 03:29 UTC (closed)
  assert.equal(getWithdrawalWindowStatus(new Date("2026-12-30T03:29:00Z")).isOpen, false);
  // Wednesday 09:00 IST = 03:30 UTC (open)
  assert.equal(getWithdrawalWindowStatus(new Date("2026-12-30T03:30:00Z")).isOpen, true);
  // Friday 18:00 IST = 12:30 UTC (closed)
  assert.equal(getWithdrawalWindowStatus(new Date("2027-01-01T12:30:00Z")).isOpen, false);
  // Saturday 11:00 IST = 05:30 UTC (closed)
  assert.equal(getWithdrawalWindowStatus(new Date("2026-12-26T05:30:00Z")).isOpen, false);
  // Sunday 12:00 IST = 06:30 UTC (closed)
  assert.equal(getWithdrawalWindowStatus(new Date("2026-12-27T06:30:00Z")).isOpen, false);
});

test("Razorpay and PhonePe HMAC webhook verification passes valid signatures and rejects tampered", () => {
  const secret = "test_secret_key_12345";
  const rzpSig = crypto
    .createHmac("sha256", secret)
    .update("order_123|pay_456", "utf8")
    .digest("hex");
  assert.equal(
    verifyRazorpayPaymentSignature({
      orderId: "order_123",
      paymentId: "pay_456",
      signature: rzpSig,
      keySecret: secret,
    }),
    true
  );
  assert.equal(
    verifyRazorpayPaymentSignature({
      orderId: "order_123",
      paymentId: "pay_tampered",
      signature: rzpSig,
      keySecret: secret,
    }),
    false
  );

  const ppeDigest = crypto
    .createHash("sha256")
    .update("payloadB64/pg/v1/pay" + secret, "utf8")
    .digest("hex");
  assert.equal(
    verifyPhonePeCallbackSignature({
      base64Payload: "payloadB64",
      endpointPath: "/pg/v1/pay",
      saltKey: secret,
      saltIndex: "1",
      xVerifyHeader: `${ppeDigest}###1`,
    }),
    true
  );
  assert.equal(
    verifyPhonePeCallbackSignature({
      base64Payload: "payloadB64",
      endpointPath: "/pg/v1/pay",
      saltKey: secret,
      saltIndex: "1",
      xVerifyHeader: "bad###1",
    }),
    false
  );
});

test("Indian rupee and lakh formatting works properly", () => {
  assert.equal(formatINRFromPaise(200000), "₹2,000");
  assert.equal(formatINRFromPaise(1200000), "₹12,000");
  assert.equal(formatINRFromPaise(13000000), "₹1,30,000");
  assert.equal(formatINRLakhFromPaise(13000000), "₹1.30 lakh");
  assert.equal(formatINRLakhFromPaise(57500000), "₹5.75 lakh");
  assert.equal(formatINRLakhFromPaise(160000000), "₹16 lakh");
  assert.equal(formatINRLakhFromPaise(2500000), "₹25,000");
});

test("all 6 languages (including Kannada) translate core keys and fallback to English", () => {
  assert.equal(translate("en", "nav.home"), "Home");
  assert.equal(translate("hi", "nav.home"), "होम");
  assert.equal(translate("ta", "nav.home"), "முகப்பு");
  assert.equal(translate("te", "nav.home"), "హోమ్");
  assert.equal(translate("mr", "nav.earnings"), "कमाई");
  assert.equal(translate("kn", "nav.home"), "ಹೋಮ್");
  assert.equal(translate("kn", "nav.watch"), "ವಾಚ್");
  assert.equal(translate("kn", "nav.earnings"), "ಗಳಿಕೆ");
  assert.equal(translate("kn", "notif.clearAll"), "ಎಲ್ಲವನ್ನೂ ಅಳಿಸಿ");
  assert.equal(translate("kn", "nonexistent.key"), "nonexistent.key");
});

test("customer-facing copy removes dev-only Preview Member and Preview Mode labels", () => {
  assert.notEqual(PREVIEW_PROFILE.fullName, "Preview Member");
  assert.equal(
    PREVIEW_ANNOUNCEMENTS.some((a) => a.title.toLowerCase().includes("preview mode")),
    false
  );
});

test("randomized unseen video picker never repeats completed videos", () => {
  const seen: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const next = pickNextUnseenPreviewCampaign({
      userId: "user-alpha",
      completedIds: seen,
    });
    assert.ok(next);
    assert.equal(seen.includes(next.id), false);
    seen.push(next.id);
  }
  const exhausted = pickNextUnseenPreviewCampaign({
    userId: "user-alpha",
    completedIds: seen,
  });
  assert.equal(exhausted, null);
});

test("legal documents contain all 9 required draft policies", () => {
  assert.equal(LEGAL_DOCUMENTS.length, 9);
  for (const doc of LEGAL_DOCUMENTS) {
    assert.equal(doc.isDraft, true);
    assert.ok(doc.sections.length > 0);
  }
});

test("masking, CSV sanitization, and safe internal links work", () => {
  assert.equal(maskAccountNumber("123456789012"), "XXXX XXXX 9012");
  assert.equal(sanitizeCsvCell("=SUM(A1:A2)"), "\"'=SUM(A1:A2)\"");
  assert.equal(safeInternalHref("/wallet"), "/wallet");
  assert.equal(safeInternalHref("https://evil.example"), "/home");
  assert.equal(safeInternalHref("//evil.example"), "/home");
});

test("reward verification enforces funding, budget, and watch duration", () => {
  assert.equal(
    validateWatchRequirement({
      watchedSeconds: 15,
      minWatchSeconds: 10,
      isFunded: false,
      remainingBudgetPaise: 5000,
      rewardPaise: 500,
    }).eligible,
    false
  );
  assert.equal(
    validateWatchRequirement({
      watchedSeconds: 12,
      minWatchSeconds: 10,
      isFunded: true,
      remainingBudgetPaise: 5000,
      rewardPaise: 500,
    }).eligible,
    true
  );
});

test("validation schemas enforce IFSC, OTP, and explicit legal consent", () => {
  assert.equal(
    bankAccountSchema.safeParse({
      accountHolderName: "Riya Sharma",
      bankName: "HDFC Bank",
      ifscCode: "HDFC0001234",
      accountNumber: "12345678901",
      upiId: "riya@okhdfcbank",
    }).success,
    true
  );
  assert.equal(
    bankAccountSchema.safeParse({
      accountHolderName: "Riya Sharma",
      bankName: "HDFC Bank",
      ifscCode: "HDFC0001234",
      accountNumber: "12345678901",
      upiId: "not-a-upi",
    }).success,
    false
  );
  assert.equal(normalizeIndianMobile("+91 98765 43210"), "9876543210");
  assert.equal(normalizeIndianMobile("12345"), null);
  assert.equal(
    otpVerifySchema.safeParse({ email: "a@b.com", code: "123456" }).success,
    true
  );
  assert.equal(
    completeProfileSchema.safeParse({
      firstName: "Aarav",
      lastName: "",
      mobile: "9876543210",
      language: "en",
      accountHolderName: "Aarav",
      bankName: "HDFC Bank",
      accountNumber: "123456789012",
      ifscCode: "HDFC0001234",
      upiId: "",
      acceptAgreement: true,
    }).success,
    true
  );
  assert.equal(
    completeProfileSchema.safeParse({
      firstName: "Aarav",
      mobile: "9876543210",
      language: "en",
      accountHolderName: "Aarav",
      bankName: "HDFC Bank",
      accountNumber: "123456789012",
      ifscCode: "HDFC0001234",
      acceptAgreement: false,
    }).success,
    false
  );
  assert.equal(
    consentAcceptanceSchema.safeParse({
      acceptUserAgreement: false,
      acceptTerms: true,
      acceptPrivacy: true,
      userAgreementVersion: "0.1-draft",
      termsVersion: "0.1-draft",
      privacyVersion: "0.1-draft",
    }).success,
    false
  );
});
