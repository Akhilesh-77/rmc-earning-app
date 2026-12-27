import { BRAND_ASSETS } from "@/config/assets";
import type {
  ActiveMembershipSummary,
  AnnouncementItem,
  BankAccountSummary,
  NotificationItem,
  RewardLedgerEntry,
  SupportTicketItem,
  UserProfile,
  WalletBucketBalance,
  WatchCampaign,
  WithdrawalRequestItem,
} from "@/types/domain";

/**
 * Clearly labelled preview/empty-state records used ONLY when Firebase/Supabase
 * credentials have not been connected locally.
 *
 * IMPORTANT: No fabricated real member earnings, testimonials, or fake payout receipts.
 */

export const PREVIEW_PROFILE: UserProfile = {
  userId: "preview-guest",
  memberCode: "RMC-PREVIEW",
  email: "Not signed in",
  emailVerified: false,
  fullName: "Preview Member",
  accountStatus: "active",
  kycStatus: "not_started",
  createdAt: "2026-12-28T00:00:00.000Z",
  isDemo: true,
};

export const EMPTY_WALLET_BUCKETS: WalletBucketBalance[] = [
  {
    bucket: "verified_rewards",
    label: "Verified Campaign Rewards",
    balancePaise: 0,
    isWithdrawable: true,
    isEnabled: true,
    note: "Eligible for withdrawal once bank account and KYC are verified.",
  },
  {
    bucket: "pending_rewards",
    label: "Pending Rewards",
    balancePaise: 0,
    isWithdrawable: false,
    isEnabled: true,
    note: "Waiting for server verification and campaign checks.",
  },
  {
    bucket: "purchased_coins",
    label: "Purchased RMC Coins",
    balancePaise: 0,
    isWithdrawable: false,
    isEnabled: false,
    note: "Disabled. 1 INR = 1 RMC Coin conversion awaits legal review.",
  },
  {
    bucket: "promo_coins",
    label: "Promotional / Bonus Coins",
    balancePaise: 0,
    isWithdrawable: false,
    isEnabled: true,
    note: "Non-withdrawable credits from approved promotions.",
  },
  {
    bucket: "refunds_adjustments",
    label: "Refunds & Adjustments",
    balancePaise: 0,
    isWithdrawable: false,
    isEnabled: true,
    note: "Auditable corrections and provider refunds.",
  },
];

export const EMPTY_MEMBERSHIPS: ActiveMembershipSummary[] = [];

export const PREVIEW_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "ann-preview-1",
    title: "Preview Mode Active",
    summary: "Membership sales, coin conversion, and live payouts remain disabled.",
    body: "You are viewing the RMC Earning App interface in preview mode. All 14 membership plans (L1–L14) are draft proposals pending legal, service, and payment approval. Connect Firebase and Supabase credentials in .env.local to enable live member records.",
    priority: "urgent",
    requiresAcknowledgement: true,
    startsAt: "2026-12-28T00:00:00.000Z",
    status: "active",
    isDemo: true,
  },
  {
    id: "ann-preview-2",
    title: "Verified Reward Rules",
    summary: "Rewards credit only after backend verification and budget confirmation.",
    body: "Campaign clips never credit rewards purely from client playback. Each completion is validated on the server against campaign schedule, funding status, remaining budget, and per-user limits.",
    priority: "important",
    requiresAcknowledgement: false,
    startsAt: "2026-12-28T00:00:00.000Z",
    status: "active",
    isDemo: true,
  },
  {
    id: "ann-preview-3",
    title: "Support Email Live",
    summary: "Write to support.rmc26@gmail.com for questions or feedback.",
    body: "For account enquiries, legal draft feedback, or partnership questions, reach the RMC team through the support form or email support.rmc26@gmail.com.",
    priority: "normal",
    requiresAcknowledgement: false,
    startsAt: "2026-12-28T00:00:00.000Z",
    status: "active",
    isDemo: true,
  },
];

/**
 * Preview campaign cards for the Watch feed.
 * Uses ImageKit brand artwork as poster fallback until RMC uploads licensed
 * 15–20s vertical sponsor video clips via the Admin dashboard.
 */
export const PREVIEW_CAMPAIGNS: WatchCampaign[] = [
  {
    id: "demo-camp-1",
    slug: "rmc-brand-intro-demo",
    sponsorName: "Real Movie Company (Demo)",
    title: "How RMC Brand Campaigns Work",
    description:
      "Demo campaign slot. Upload licensed 15–20 second vertical MP4 clips in /admin to replace this preview.",
    category: "App Introductions",
    videoUrl: "",
    posterUrl: BRAND_ASSETS.bannerMain,
    durationSeconds: 15,
    minWatchSeconds: 10,
    rewardPaise: 500, // ₹5.00 demo reward
    remainingBudgetPaise: 250000,
    totalBudgetPaise: 250000,
    requiredPlanId: null,
    eligibilityLabel: "Open to all verified accounts",
    completionRequirements: "Watch for 10 seconds to run the server check demo.",
    endsAt: "2027-03-31T23:59:59.000Z",
    termsText:
      "Demo only. No real money is credited until Supabase and a funded sponsor budget are connected.",
    isDailyTask: true,
    isFunded: true,
    isDemo: true,
    likeCount: 0,
  },
  {
    id: "demo-camp-2",
    slug: "regional-cinema-preview-demo",
    sponsorName: "Partner Studio Slot (Demo)",
    title: "Regional Release Teaser Slot",
    description:
      "Reserved slot for upcoming partner trailer promotions delivered via ImageKit signed or public streams.",
    category: "Entertainment Teasers",
    videoUrl: "",
    posterUrl: BRAND_ASSETS.rmcArtwork,
    durationSeconds: 18,
    minWatchSeconds: 12,
    rewardPaise: 800, // ₹8.00 demo reward
    remainingBudgetPaise: 400000,
    totalBudgetPaise: 400000,
    requiredPlanId: null,
    eligibilityLabel: "Open to all verified accounts",
    completionRequirements: "Watch for 12 seconds to trigger verification.",
    endsAt: "2027-03-31T23:59:59.000Z",
    termsText:
      "Demo slot for QA testing vertical swipe, like, share, bookmark, and server-confirmed confetti flow.",
    isDailyTask: true,
    isFunded: true,
    isDemo: true,
    likeCount: 0,
  },
  {
    id: "demo-camp-3",
    slug: "levels-overview-demo",
    sponsorName: "RMC Membership Guide (Demo)",
    title: "Membership Services Overview",
    description:
      "Explains service-based membership tiers L1 Starter to L14 RMC Legend. Memberships are draft proposals.",
    category: "Member Updates",
    videoUrl: "",
    posterUrl: BRAND_ASSETS.levelsOverview,
    durationSeconds: 20,
    minWatchSeconds: 15,
    rewardPaise: 0,
    remainingBudgetPaise: 0,
    totalBudgetPaise: 0,
    requiredPlanId: null,
    eligibilityLabel: "Informational — no reward attached",
    completionRequirements: "No reward configured for this informational clip.",
    endsAt: "2027-06-30T23:59:59.000Z",
    termsText: "Informational preview only.",
    isDailyTask: false,
    isFunded: false,
    isDemo: true,
    likeCount: 0,
  },
];

export const EMPTY_REWARD_LEDGER: RewardLedgerEntry[] = [];
export const EMPTY_BANK_ACCOUNTS: BankAccountSummary[] = [];
export const EMPTY_WITHDRAWALS: WithdrawalRequestItem[] = [];
export const EMPTY_TICKETS: SupportTicketItem[] = [];

export const PREVIEW_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    category: "announcement",
    title: "Preview mode is active",
    body: "Live membership sales and payouts are disabled until approvals are complete.",
    actionHref: "/announcements",
    isRead: false,
    createdAt: "2026-12-28T00:00:00.000Z",
  },
  {
    id: "notif-2",
    category: "security",
    title: "Complete legal review before launch",
    body: "All nine policy pages are marked as drafts pending legal review.",
    actionHref: "/legal/user-agreement",
    isRead: false,
    createdAt: "2026-12-28T00:00:00.000Z",
  },
];

export const SUPPORT_FAQS = [
  {
    q: "Are membership plans L1–L14 open for purchase right now?",
    a: "No. All 14 plans are draft proposals while services, pricing, payment setup, and legal reviews are completed.",
  },
  {
    q: "When do Watch rewards show as earned?",
    a: "Only after our server checks completion rules, campaign funding, remaining budget, and writes a reward ledger entry.",
  },
  {
    q: "Can I withdraw RMC Coins?",
    a: "No. Only the Verified Campaign Rewards balance is eligible for withdrawal. The 1 INR = 1 RMC Coin conversion stays disabled pending review.",
  },
  {
    q: "How do I contact the RMC team?",
    a: "Submit a support ticket here or write directly to support.rmc26@gmail.com.",
  },
];
