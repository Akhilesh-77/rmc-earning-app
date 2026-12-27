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
  assert.ok(
    WATCH_ASSETS.earningBadge.includes("earnings%20icon%20in%20watch%20page.png")
  );
  assert.equal(
    ACCOUNT_ICON_ASSETS.membership,
    "https://ik.imagekit.io/zwh8qb9f7/Membership%20%20profile%20page%20icon.png"
  );
});

test("all 14 membership plans match exact amounts and stay unapproved", () => {
  assert.equal(PROPOSED_MEMBERSHIP_PLANS.length, 14);
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[0].id, "L1");
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[0].proposedPricePaise, 200000);
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[6].id, "L7");
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[6].proposedPricePaise, 13000000);
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[13].id, "L14");
  assert.equal(PROPOSED_MEMBERSHIP_PLANS[13].proposedPricePaise, 160000000);
  for (const plan of PROPOSED_MEMBERSHIP_PLANS) {
    assert.equal(plan.status, "draft");
  }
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
  const first = pickNextUnseenPreviewCampaign({
    userId: "user-alpha",
    completedIds: [],
  });
  assert.ok(first);
  const second = pickNextUnseenPreviewCampaign({
    userId: "user-alpha",
    completedIds: [first.id],
  });
  assert.ok(second);
  assert.notEqual(first.id, second.id);

  const third = pickNextUnseenPreviewCampaign({
    userId: "user-alpha",
    completedIds: [first.id, second.id],
  });
  assert.ok(third);

  const exhausted = pickNextUnseenPreviewCampaign({
    userId: "user-alpha",
    completedIds: [first.id, second.id, third.id],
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
    }).success,
    true
  );
  assert.equal(
    otpVerifySchema.safeParse({ email: "a@b.com", code: "123456" }).success,
    true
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
