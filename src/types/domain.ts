import type { LevelCode } from "@/config/assets";

export type WalletBucket =
  | "verified_rewards"
  | "pending_rewards"
  | "purchased_coins"
  | "promo_coins"
  | "refunds_adjustments";

export type AdminRole =
  | "super_admin"
  | "finance_admin"
  | "campaign_admin"
  | "support_agent"
  | "compliance_reviewer";

export interface UserProfile {
  userId: string;
  memberCode: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
  phoneOptional?: string;
  avatarUrl?: string;
  accountStatus: "active" | "restricted" | "suspended" | "deletion_requested";
  kycStatus: "not_started" | "pending" | "verified" | "rejected";
  createdAt: string;
  isDemo?: boolean;
}

export interface WalletBucketBalance {
  bucket: WalletBucket;
  label: string;
  balancePaise: number;
  isWithdrawable: boolean;
  isEnabled: boolean;
  note: string;
}

export interface ActiveMembershipSummary {
  id: string;
  planId: LevelCode;
  planName: string;
  status: "pending" | "active" | "expired" | "upgraded" | "cancelled";
  startedAt: string;
  expiresAt: string;
  isDemo?: boolean;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  summary: string;
  body: string;
  priority: "normal" | "important" | "urgent";
  requiresAcknowledgement: boolean;
  startsAt: string;
  endsAt?: string | null;
  status: "draft" | "active" | "archived";
  isDemo?: boolean;
}

export interface WatchCampaign {
  id: string;
  slug: string;
  sponsorName: string;
  title: string;
  description: string;
  category: string;
  videoUrl: string;
  posterUrl?: string;
  durationSeconds: number;
  minWatchSeconds: number;
  rewardPaise: number;
  remainingBudgetPaise: number;
  totalBudgetPaise: number;
  requiredPlanId: LevelCode | null;
  eligibilityLabel: string;
  completionRequirements: string;
  endsAt: string;
  termsText: string;
  isDailyTask: boolean;
  isFunded: boolean;
  isDemo: boolean;
  likeCount: number;
}

export interface RewardLedgerEntry {
  id: string;
  referenceNo: string;
  date: string;
  campaignTitle: string;
  description: string;
  category: string;
  amountPaise: number;
  direction: "credit" | "debit";
  status: "pending" | "verified" | "reversed";
  isDemo?: boolean;
}

export interface BankAccountSummary {
  id: string;
  accountHolderName: string;
  bankName: string;
  ifscCode: string;
  maskedAccountNumber: string;
  verificationStatus: "pending" | "verified" | "rejected";
  rejectionReason?: string;
  isPrimary: boolean;
}

export interface WithdrawalRequestItem {
  id: string;
  referenceNo: string;
  amountPaise: number;
  maskedBank: string;
  status:
    | "requested"
    | "under_review"
    | "processing"
    | "succeeded"
    | "failed"
    | "rejected"
    | "cancelled";
  createdAt: string;
  isSandbox: boolean;
}

export interface SupportTicketItem {
  id: string;
  ticketNo: string;
  category:
    | "general"
    | "account"
    | "watch_reward"
    | "membership"
    | "payment"
    | "withdrawal"
    | "kyc"
    | "legal";
  subject: string;
  status: "open" | "in_progress" | "waiting_user" | "resolved" | "closed" | "escalated";
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: string;
  messages: {
    id: string;
    senderRole: "member" | "staff" | "system";
    body: string;
    createdAt: string;
  }[];
}

export interface NotificationItem {
  id: string;
  category: "reward" | "campaign" | "membership" | "security" | "announcement" | "support" | "payment";
  title: string;
  body: string;
  actionHref?: string;
  isRead: boolean;
  createdAt: string;
}
