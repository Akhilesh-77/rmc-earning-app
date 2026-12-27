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
import { PROPOSED_MEMBERSHIP_PLANS } from "../src/config/membership-plans.ts";
import { LEGAL_DOCUMENTS } from "../src/config/legal-docs.ts";
import {
  formatINRFromPaise,
  maskAccountNumber,
  safeInternalHref,
  sanitizeCsvCell,
} from "../src/lib/utils.ts";
import { validateWatchRequirement } from "../src/lib/rewards/engine.ts";
import {
  bankAccountSchema,
  consentAcceptanceSchema,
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
  assert.ok(WATCH_ASSETS.earningBadge.includes("earnings%20icon%20in%20watch%20page.png"));
  // Double-space URL in ImageKit must remain untouched
  assert.equal(
    ACCOUNT_ICON_ASSETS.membership,
    "https://ik.imagekit.io/zwh8qb9f7/Membership%20%20profile%20page%20icon.png"
  );
});

test("all 14 membership plans are draft proposals with exact paise values", () => {
  assert.equal(PROPOSED_MEMBERSHIP_PLANS.length, 14);
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[0].id, "L1");
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[0].proposedPricePaise, 200000);
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[13].id, "L14");
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[13].proposedPricePaise, 160000000);
  for (const plan of PROPOSED_MEMBERSHIP_PLANS) {
    assert.equal(plan.status, "draft");
  }
});

test("legal documents contain all 9 required draft policies", () => {
  assert.equal(LEGAL_DOCUMENTS.length, 9);
  for (const doc of LEGAL_DOCUMENTS) {
    assert.equal(doc.isDraft, true);
    assert.ok(doc.sections.length > 0);
  }
});

test("financial formatting, masking, and CSV sanitization helpers work safely", () => {
  assert.equal(formatINRFromPaise(2500000), "₹25,000");
  assert.equal(formatINRFromPaise(550, true), "₹5.50");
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
      watchedSeconds: 15,
      minWatchSeconds: 10,
      isFunded: true,
      remainingBudgetPaise: 300,
      rewardPaise: 500,
    }).eligible,
    false
  );

  assert.equal(
    validateWatchRequirement({
      watchedSeconds: 5,
      minWatchSeconds: 10,
      isFunded: true,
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
    }).success,
    true
  );
  assert.equal(
    bankAccountSchema.safeParse({
      accountHolderName: "Riya Sharma",
      bankName: "HDFC Bank",
      ifscCode: "BADIFSC",
      accountNumber: "123",
    }).success,
    false
  );
  assert.equal(
    otpVerifySchema.safeParse({ email: "a@b.com", code: "123456" }).success,
    true
  );
  assert.equal(
    otpVerifySchema.safeParse({ email: "a@b.com", code: "12ab" }).success,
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
