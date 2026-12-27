import { ACCOUNT_ICON_ASSETS, EARNINGS_ICON_ASSETS, HOME_SHORTCUT_ASSETS, NAVBAR_ICON_ASSETS } from "./assets";

export const SITE = {
  companyName: "Real Movie Company",
  brandName: "RMC",
  appName: "RMC Earning App",
  tagline: "WATCH • EARN • ENJOY",
  mission: "Connect brands & users with real earning opportunities.",
  supportEmail: "support.rmc26@gmail.com",
  currency: "INR",
} as const;

export const FEATURE_FLAGS = {
  liveMembershipSales:
    process.env.NEXT_PUBLIC_ENABLE_LIVE_MEMBERSHIP_SALES === "true",
  coinConversion:
    process.env.NEXT_PUBLIC_ENABLE_COIN_CONVERSION === "true",
  livePayments: process.env.NEXT_PUBLIC_ENABLE_LIVE_PAYMENTS === "true",
} as const;

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "ta", label: "Tamil", nativeLabel: "தமிழ்" },
  { code: "te", label: "Telugu", nativeLabel: "తెలుగు" },
  { code: "mr", label: "Marathi", nativeLabel: "मराठी" },
  { code: "kn", label: "Kannada", nativeLabel: "ಕನ್ನಡ" },
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]["code"];

/**
 * Exact 5 bottom navigation tabs specified in Part 3.
 */
export const BOTTOM_NAV_ITEMS = [
  { id: "home", label: "Home", href: "/home", icon: NAVBAR_ICON_ASSETS.home },
  { id: "watch", label: "Watch", href: "/watch", icon: NAVBAR_ICON_ASSETS.watch },
  { id: "level", label: "Levels", href: "/levels", icon: NAVBAR_ICON_ASSETS.level },
  {
    id: "earnings",
    label: "Earnings",
    href: "/earnings",
    icon: NAVBAR_ICON_ASSETS.earnings,
  },
  {
    id: "account",
    label: "Account",
    href: "/account",
    icon: NAVBAR_ICON_ASSETS.account,
  },
] as const;

/**
 * Exact homepage two-column shortcut order specified in Part 4D.
 */
export const HOME_SHORTCUTS = [
  {
    id: "watch",
    label: "Watch",
    href: "/watch",
    icon: HOME_SHORTCUT_ASSETS.watch,
    accent: "cyan",
  },
  {
    id: "levels",
    label: "RMC Levels",
    href: "/levels",
    icon: HOME_SHORTCUT_ASSETS.rmcLevels,
    accent: "gold",
  },
  {
    id: "daily-tasks",
    label: "Daily Tasks",
    href: "/watch?mode=daily",
    icon: HOME_SHORTCUT_ASSETS.dailyTasks,
    accent: "pink",
  },
  {
    id: "earnings",
    label: "Earnings",
    href: "/earnings",
    icon: HOME_SHORTCUT_ASSETS.earnings,
    accent: "amber",
  },
  {
    id: "invite",
    label: "Invite Friends",
    href: "/account/referrals",
    icon: HOME_SHORTCUT_ASSETS.inviteFriends,
    accent: "blue",
  },
  {
    id: "download",
    label: "Download App",
    href: "#download-app",
    icon: HOME_SHORTCUT_ASSETS.downloadApp,
    accent: "cyan",
    isInstallAction: true,
  },
  {
    id: "membership",
    label: "My Membership",
    href: "/account/membership",
    icon: HOME_SHORTCUT_ASSETS.myMembership,
    accent: "purple",
  },
  {
    id: "wallet",
    label: "My Wallet",
    href: "/wallet",
    icon: HOME_SHORTCUT_ASSETS.myWallet,
    accent: "gold",
  },
] as const;

/**
 * Exact Earnings shortcuts specified in Part 7.
 */
export const EARNINGS_SHORTCUTS = [
  { id: "calendar", label: "Earnings Calendar", href: "/earnings/calendar", icon: EARNINGS_ICON_ASSETS.calendar },
  { id: "history", label: "Earnings History", href: "/earnings/history", icon: EARNINGS_ICON_ASSETS.history },
  { id: "statement", label: "Earnings Statement", href: "/earnings/statements", icon: EARNINGS_ICON_ASSETS.statement },
  { id: "membership", label: "Membership", href: "/account/membership", icon: EARNINGS_ICON_ASSETS.membership },
  { id: "pending", label: "Pending Rewards", href: "/earnings/history?status=pending", icon: EARNINGS_ICON_ASSETS.pendingRewards },
  { id: "referrals", label: "Referrals", href: "/account/referrals", icon: EARNINGS_ICON_ASSETS.referrals },
  { id: "rewards", label: "Rewards", href: "/account/rewards", icon: EARNINGS_ICON_ASSETS.rewards },
  { id: "coins", label: "Wallet Coins", href: "/wallet", icon: EARNINGS_ICON_ASSETS.walletCoins },
  { id: "withdraw", label: "Withdraw", href: "/wallet/withdraw", icon: EARNINGS_ICON_ASSETS.withdraw },
  { id: "support", label: "Customer Support", href: "/support", icon: EARNINGS_ICON_ASSETS.customerSupport },
  { id: "analytics", label: "Earnings Analytics", href: "/earnings/analytics", icon: EARNINGS_ICON_ASSETS.analytics },
  { id: "profile", label: "Profile", href: "/profile", icon: EARNINGS_ICON_ASSETS.profile },
] as const;

/**
 * Exact 24-item Account menu order specified in Part 8.
 */
export const ACCOUNT_MENU_ITEMS = [
  { id: "profile", label: "Profile", href: "/profile", icon: ACCOUNT_ICON_ASSETS.profile },
  { id: "my-wallet", label: "My Wallet", href: "/wallet", icon: ACCOUNT_ICON_ASSETS.myWallet },
  { id: "add-money", label: "Add Money", href: "/wallet/add-money", icon: ACCOUNT_ICON_ASSETS.addMoney },
  { id: "withdraw", label: "Withdraw", href: "/wallet/withdraw", icon: ACCOUNT_ICON_ASSETS.withdraw },
  { id: "earnings", label: "Earnings", href: "/earnings", icon: ACCOUNT_ICON_ASSETS.earnings },
  { id: "bank-account", label: "Bank Account", href: "/account/bank-accounts", icon: ACCOUNT_ICON_ASSETS.bankAccount },
  { id: "kyc", label: "KYC Verification", href: "/account/kyc", icon: ACCOUNT_ICON_ASSETS.kycVerification },
  { id: "membership", label: "Membership", href: "/account/membership", icon: ACCOUNT_ICON_ASSETS.membership },
  { id: "upgrade-level", label: "Upgrade Level", href: "/levels?view=upgrade", icon: ACCOUNT_ICON_ASSETS.upgradeLevel },
  { id: "tx-history", label: "Transaction History", href: "/wallet/transactions", icon: ACCOUNT_ICON_ASSETS.transactionHistory },
  { id: "payment-history", label: "Payment History", href: "/wallet/payments", icon: ACCOUNT_ICON_ASSETS.paymentHistory },
  { id: "membership-history", label: "Membership History", href: "/account/membership-history", icon: ACCOUNT_ICON_ASSETS.membershipHistory },
  { id: "referrals", label: "Referrals", href: "/account/referrals", icon: ACCOUNT_ICON_ASSETS.referrals },
  { id: "rewards", label: "Rewards", href: "/account/rewards", icon: ACCOUNT_ICON_ASSETS.rewards },
  { id: "notifications", label: "Notifications", href: "/notifications", icon: ACCOUNT_ICON_ASSETS.notifications },
  { id: "security", label: "Security & Privacy", href: "/account/security", icon: ACCOUNT_ICON_ASSETS.securityPrivacy },
  { id: "settings", label: "Settings", href: "/account/settings", icon: ACCOUNT_ICON_ASSETS.settings },
  { id: "language", label: "Language", href: "/account/settings#language", icon: ACCOUNT_ICON_ASSETS.language },
  { id: "user-agreement", label: "User Agreement", href: "/legal/user-agreement", icon: ACCOUNT_ICON_ASSETS.userAgreement },
  { id: "terms", label: "Terms & Conditions", href: "/legal/terms-and-conditions", icon: ACCOUNT_ICON_ASSETS.termsConditions },
  { id: "privacy", label: "Privacy Policy", href: "/legal/privacy-policy", icon: ACCOUNT_ICON_ASSETS.privacyPolicy },
  { id: "support", label: "Customer Support", href: "/support", icon: ACCOUNT_ICON_ASSETS.customerSupport },
  { id: "about", label: "About Company", href: "/about", icon: ACCOUNT_ICON_ASSETS.aboutCompany },
  { id: "logout", label: "Logout", href: "#logout", icon: ACCOUNT_ICON_ASSETS.logout, isLogoutAction: true },
] as const;
