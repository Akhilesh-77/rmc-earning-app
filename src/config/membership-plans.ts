import { LEVEL_BADGE_ASSETS, type LevelCode } from "./assets";

export type PlanStatus = "draft" | "approved" | "disabled";

export const MAX_QUANTITY_PER_LEVEL = 6;

export interface MembershipPlanConfig {
  id: LevelCode;
  levelNumber: number;
  slug: string;
  name: string;
  /** Membership amount stored in integer paise (INR * 100). */
  proposedPricePaise: number;
  durationDays: number;
  status: PlanStatus;
  maxQuantityPerUser: number;
  /** Configurable funded campaign metrics (null until funded & approved in Admin). */
  videosPerDay: number | null;
  rewardPerVideoPaise: number | null;
  shortDescription: string;
  servicesIncluded: string[];
  privileges: string[];
  campaignCategories: string[];
  supportTier: string;
  maxConcurrentCampaigns: number;
  renewalRule: string;
  eligibilityNotes: string;
  accentHex: string;
  badgeUrl: string;
}

/**
 * Proposed RMC membership plans (L1–L14).
 *
 * All plans default to status: "draft" and are NOT available for live purchase
 * until underlying services, pricing, payment setup, and Indian legal reviews
 * are signed off and approved in the admin dashboard.
 *
 * Pricing differences reflect member services, campaign access, and support tiers.
 * Memberships are NOT deposits and never guarantee financial returns.
 */
export const PROPOSED_MEMBERSHIP_PLANS: MembershipPlanConfig[] = [
  {
    id: "L1",
    levelNumber: 1,
    slug: "starter",
    name: "Starter",
    proposedPricePaise: 200000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 6,
    rewardPerVideoPaise: 1000,
    shortDescription: "Basic access to brand clips and member tools.",
    servicesIncluded: [
      "Standard campaign discovery",
      "Basic earnings calendar & history",
      "Saved video playlist",
    ],
    privileges: ["Standard email ticket support", "Monthly account summary"],
    campaignCategories: ["General Brand Clips", "App Introductions"],
    supportTier: "Standard (48h target)",
    maxConcurrentCampaigns: 2,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Open to verified Indian residents aged 18+.",
    accentHex: "#00D5E8",
    badgeUrl: LEVEL_BADGE_ASSETS.L1,
  },
  {
    id: "L2",
    levelNumber: 2,
    slug: "bronze",
    name: "Bronze",
    proposedPricePaise: 600000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 10,
    rewardPerVideoPaise: 2000,
    shortDescription: "Expanded campaign catalogue and downloadable statements.",
    servicesIncluded: [
      "All Starter services",
      "Downloadable CSV earnings statements",
      "Extended saved clips library",
    ],
    privileges: ["Campaign start reminders", "Early notice of public events"],
    campaignCategories: ["General Brand Clips", "Regional Promotions"],
    supportTier: "Standard (36h target)",
    maxConcurrentCampaigns: 4,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Email verification required.",
    accentHex: "#CD7F32",
    badgeUrl: LEVEL_BADGE_ASSETS.L2,
  },
  {
    id: "L3",
    levelNumber: 3,
    slug: "silver",
    name: "Silver",
    proposedPricePaise: 1200000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 15,
    rewardPerVideoPaise: 3000,
    shortDescription: "Regional campaign access and analytics filters.",
    servicesIncluded: [
      "All Bronze services",
      "Category breakdown analytics",
      "Multi-language feed preferences",
    ],
    privileges: ["Priority campaign notifications", "Quarterly member digest"],
    campaignCategories: [
      "General Brand Clips",
      "Regional Promotions",
      "Entertainment Teasers",
    ],
    supportTier: "Priority Email (24h target)",
    maxConcurrentCampaigns: 6,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Completed profile required.",
    accentHex: "#C0C7D4",
    badgeUrl: LEVEL_BADGE_ASSETS.L3,
  },
  {
    id: "L4",
    levelNumber: 4,
    slug: "gold",
    name: "Gold",
    proposedPricePaise: 2500000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 20,
    rewardPerVideoPaise: 5000,
    shortDescription: "Brand preview access and enhanced reporting.",
    servicesIncluded: [
      "All Silver services",
      "Extended campaign analytics window",
      "Early trailer screening polls",
    ],
    privileges: ["Gold member profile badge", "Faster ticket routing"],
    campaignCategories: [
      "General Brand Clips",
      "Entertainment Teasers",
      "Consumer Brands",
    ],
    supportTier: "Priority Queue (24h target)",
    maxConcurrentCampaigns: 8,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "KYC may be requested before payouts.",
    accentHex: "#FFD447",
    badgeUrl: LEVEL_BADGE_ASSETS.L4,
  },
  {
    id: "L5",
    levelNumber: 5,
    slug: "platinum",
    name: "Platinum",
    proposedPricePaise: 5000000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 25,
    rewardPerVideoPaise: 8000,
    shortDescription: "Media screening access and dedicated category alerts.",
    servicesIncluded: [
      "All Gold services",
      "Full annual analytics export",
      "Custom campaign alert rules",
    ],
    privileges: ["Member feedback workshops", "Screening invite eligibility"],
    campaignCategories: [
      "Consumer Brands",
      "Entertainment Teasers",
      "Event Promotions",
    ],
    supportTier: "Fast-track Support (18h target)",
    maxConcurrentCampaigns: 10,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Verified account and email required.",
    accentHex: "#9BE7FF",
    badgeUrl: LEVEL_BADGE_ASSETS.L5,
  },
  {
    id: "L6",
    levelNumber: 6,
    slug: "titanium",
    name: "Titanium",
    proposedPricePaise: 8500000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 30,
    rewardPerVideoPaise: 12000,
    shortDescription: "Studio preview briefings and multi-brand tools.",
    servicesIncluded: [
      "All Platinum services",
      "Studio preview digest",
      "Multi-campaign tracker view",
    ],
    privileges: ["Beta feature previews", "Event registration priority"],
    campaignCategories: [
      "Entertainment Teasers",
      "Event Promotions",
      "Digital Media",
    ],
    supportTier: "Fast-track Support (12h target)",
    maxConcurrentCampaigns: 12,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "KYC verification recommended.",
    accentHex: "#7C93B0",
    badgeUrl: LEVEL_BADGE_ASSETS.L6,
  },
  {
    id: "L7",
    levelNumber: 7,
    slug: "sapphire",
    name: "Sapphire",
    proposedPricePaise: 13000000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 35,
    rewardPerVideoPaise: 16000,
    shortDescription: "Expanded event passes and brand feedback access.",
    servicesIncluded: [
      "All Titanium services",
      "Detailed statement PDF layout",
      "Partner festival updates",
    ],
    privileges: ["Invite to online Q&A sessions", "Dedicated help desk tag"],
    campaignCategories: ["Digital Media", "Event Promotions", "Film Launches"],
    supportTier: "Dedicated Desk (12h target)",
    maxConcurrentCampaigns: 14,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Verified profile and KYC required before activation.",
    accentHex: "#168BFF",
    badgeUrl: LEVEL_BADGE_ASSETS.L7,
  },
  {
    id: "L8",
    levelNumber: 8,
    slug: "emerald",
    name: "Emerald",
    proposedPricePaise: 19000000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 40,
    rewardPerVideoPaise: 20000,
    shortDescription: "Regional showcase access and structured reporting.",
    servicesIncluded: [
      "All Sapphire services",
      "Regional film showcase calendar",
      "Custom tag filters for history",
    ],
    privileges: ["Showcase RSVP access", "Quarterly platform townhall"],
    campaignCategories: ["Film Launches", "Regional Cinema", "Brand Stories"],
    supportTier: "Dedicated Desk (10h target)",
    maxConcurrentCampaigns: 16,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Full KYC verification required.",
    accentHex: "#1ED760",
    badgeUrl: LEVEL_BADGE_ASSETS.L8,
  },
  {
    id: "L9",
    levelNumber: 9,
    slug: "ruby",
    name: "Ruby",
    proposedPricePaise: 27500000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 45,
    rewardPerVideoPaise: 25000,
    shortDescription: "Priority cinema announcements and member lounge.",
    servicesIncluded: [
      "All Emerald services",
      "Early brand brief previews",
      "Multi-year statement archive",
    ],
    privileges: ["Virtual red-carpet updates", "Priority dispute review"],
    campaignCategories: ["Regional Cinema", "Brand Stories", "OTT Releases"],
    supportTier: "Priority Desk (8h target)",
    maxConcurrentCampaigns: 18,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Full KYC and bank verification required.",
    accentHex: "#FF3B6B",
    badgeUrl: LEVEL_BADGE_ASSETS.L9,
  },
  {
    id: "L10",
    levelNumber: 10,
    slug: "diamond",
    name: "Diamond",
    proposedPricePaise: 40000000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 50,
    rewardPerVideoPaise: 32000,
    shortDescription: "Executive screening invites and full analytics suite.",
    servicesIncluded: [
      "All Ruby services",
      "Executive campaign reporting",
      "Partner studio event bulletin",
    ],
    privileges: ["Virtual screening passes", "Direct escalation channel"],
    campaignCategories: ["OTT Releases", "Film Launches", "National Brands"],
    supportTier: "Direct Specialist (8h target)",
    maxConcurrentCampaigns: 20,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Compliance review before activation.",
    accentHex: "#7CEBFF",
    badgeUrl: LEVEL_BADGE_ASSETS.L10,
  },
  {
    id: "L11",
    levelNumber: 11,
    slug: "crown",
    name: "Crown",
    proposedPricePaise: 57500000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 55,
    rewardPerVideoPaise: 42000,
    shortDescription: "Curated festival access and advisor-level support.",
    servicesIncluded: [
      "All Diamond services",
      "Curated media festival updates",
      "Annual audit-ready export pack",
    ],
    privileges: ["Crown badge", "Member advisory panel eligibility"],
    campaignCategories: ["National Brands", "Film Launches", "Premieres"],
    supportTier: "Named Specialist (6h target)",
    maxConcurrentCampaigns: 22,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Compliance review before activation.",
    accentHex: "#F6AA36",
    badgeUrl: LEVEL_BADGE_ASSETS.L11,
  },
  {
    id: "L12",
    levelNumber: 12,
    slug: "imperial",
    name: "Imperial",
    proposedPricePaise: 80000000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 60,
    rewardPerVideoPaise: 55000,
    shortDescription: "Premiere event briefings and account concierge.",
    servicesIncluded: [
      "All Crown services",
      "Premiere calendar access",
      "Dedicated quarterly review call",
    ],
    privileges: ["Imperial badge", "Event guest-list eligibility"],
    campaignCategories: ["Premieres", "Studio Partnerships", "National Brands"],
    supportTier: "Account Concierge (4h target)",
    maxConcurrentCampaigns: 25,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Compliance and legal review required.",
    accentHex: "#C04BFF",
    badgeUrl: LEVEL_BADGE_ASSETS.L12,
  },
  {
    id: "L13",
    levelNumber: 13,
    slug: "sovereign",
    name: "Sovereign",
    proposedPricePaise: 115000000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 70,
    rewardPerVideoPaise: 70000,
    shortDescription: "Full studio calendar access and priority concierge.",
    servicesIncluded: [
      "All Imperial services",
      "Studio slate briefings",
      "Priority event coordination",
    ],
    privileges: ["Sovereign badge", "Annual executive briefing invite"],
    campaignCategories: ["Studio Partnerships", "Premieres", "Flagship Events"],
    supportTier: "Priority Concierge (4h target)",
    maxConcurrentCampaigns: 28,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Manual compliance review required.",
    accentHex: "#FF5C93",
    badgeUrl: LEVEL_BADGE_ASSETS.L13,
  },
  {
    id: "L14",
    levelNumber: 14,
    slug: "rmc-legend",
    name: "RMC Legend",
    proposedPricePaise: 160000000,
    durationDays: 365,
    status: "draft",
    maxQuantityPerUser: MAX_QUANTITY_PER_LEVEL,
    videosPerDay: 80,
    rewardPerVideoPaise: 90000,
    shortDescription: "Top service tier with full RMC event and desk access.",
    servicesIncluded: [
      "All Sovereign services",
      "Full annual event calendar",
      "Custom statement & tax-summary formatting",
    ],
    privileges: ["RMC Legend badge", "Direct executive support desk"],
    campaignCategories: [
      "Studio Partnerships",
      "Premieres",
      "Flagship Events",
      "Special Releases",
    ],
    supportTier: "Executive Desk (2h target)",
    maxConcurrentCampaigns: 30,
    renewalRule: "Optional annual renewal. No auto-debit.",
    eligibilityNotes: "Manual compliance and legal review required.",
    accentHex: "#FFD447",
    badgeUrl: LEVEL_BADGE_ASSETS.L14,
  },
];

export function getPlanById(id: string): MembershipPlanConfig | undefined {
  return PROPOSED_MEMBERSHIP_PLANS.find(
    (plan) => plan.id.toLowerCase() === id.toLowerCase() || plan.slug === id.toLowerCase()
  );
}

export function getIllustrativeLevelMetrics(plan: MembershipPlanConfig) {
  if (plan.videosPerDay === null || plan.rewardPerVideoPaise === null) {
    return null;
  }
  const dailyMaxPaise = plan.videosPerDay * plan.rewardPerVideoPaise;
  return {
    videosPerDay: plan.videosPerDay,
    rewardPerVideoPaise: plan.rewardPerVideoPaise,
    dailyMaxPaise,
    monthlyMaxPaise: dailyMaxPaise * 30,
    annualMaxPaise: dailyMaxPaise * 365,
  };
}

export function formatPaiseToINR(paise: number, showDecimals = false): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}
