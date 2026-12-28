"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase/client";
import type { LanguageCode } from "@/config/site";
import { translate } from "@/lib/i18n/translations";
import {
  EMPTY_BANK_ACCOUNTS,
  EMPTY_REWARD_LEDGER,
  EMPTY_TICKETS,
  EMPTY_WITHDRAWALS,
  PREVIEW_ANNOUNCEMENTS,
  PREVIEW_NOTIFICATIONS,
  PREVIEW_PROFILE,
} from "@/lib/demo/data";
import type {
  AnnouncementItem,
  BankAccountSummary,
  NotificationItem,
  RewardLedgerEntry,
  SupportTicketItem,
  UserProfile,
  WithdrawalRequestItem,
} from "@/types/domain";

export type Theme = "dark" | "light";
export type FontFamilyPref = "default" | "arial" | "times";
export type TextSizePref = "small" | "medium" | "large" | "xlarge";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
  fontFamily: FontFamilyPref;
  setFontFamily: (font: FontFamilyPref) => void;
  textSize: TextSizePref;
  setTextSize: (size: TextSizePref) => void;
  isOnline: boolean;
  supabaseReady: boolean;
  authLoading: boolean;
  supabaseUser: User | null;
  profile: UserProfile;
  isAuthenticated: boolean;
  isAdmin: boolean;
  adminRole: string | null;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
  refreshUserData: () => Promise<void>;
  // Push notifications
  pushPermission: NotificationPermission | "unsupported";
  requestPushPermission: () => Promise<NotificationPermission | "unsupported">;
  // PWA install & update
  canInstallPwa: boolean;
  promptInstallPwa: () => Promise<"installed" | "dismissed" | "unsupported">;
  showInstallHelp: boolean;
  setShowInstallHelp: (open: boolean) => void;
  pwaUpdateReady: boolean;
  applyPwaUpdate: () => void;
  // Local/preview synced state
  announcements: AnnouncementItem[];
  acknowledgedAnnouncementIds: string[];
  acknowledgeAnnouncement: (id: string) => void;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  likedCampaignIds: string[];
  toggleLikeCampaign: (id: string) => void;
  savedCampaignIds: string[];
  toggleSaveCampaign: (id: string) => void;
  completedVideoIds: string[];
  markVideoCompletedLocal: (id: string) => void;
  membershipQuantities: Record<string, number>;
  requestLevelSlotLocal: (planId: string) => { ok: boolean; quantity: number; reason?: string };
  rewardLedger: RewardLedgerEntry[];
  addDemoLedgerEntry: (entry: RewardLedgerEntry) => void;
  bankAccounts: BankAccountSummary[];
  addBankAccountLocal: (account: BankAccountSummary) => void;
  removeBankAccountLocal: (id: string) => void;
  withdrawals: WithdrawalRequestItem[];
  addWithdrawalLocal: (req: WithdrawalRequestItem) => void;
  tickets: SupportTicketItem[];
  addTicketLocal: (ticket: SupportTicketItem) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseClientConfigured();
  const [theme, setThemeState] = useState<Theme>("dark");
  const [language, setLanguageState] = useState<LanguageCode>("en");
  const [fontFamily, setFontFamilyState] = useState<FontFamilyPref>("default");
  const [textSize, setTextSizeState] = useState<TextSizePref>("medium");
  const [isOnline, setIsOnline] = useState(true);
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [dbProfile, setDbProfile] = useState<Partial<UserProfile> | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(supabaseReady);
  const [pushPermission, setPushPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  const [acknowledgedAnnouncementIds, setAcknowledgedAnnouncementIds] = useState<
    string[]
  >([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    PREVIEW_NOTIFICATIONS
  );
  const [likedCampaignIds, setLikedCampaignIds] = useState<string[]>([]);
  const [savedCampaignIds, setSavedCampaignIds] = useState<string[]>([]);
  const [completedVideoIds, setCompletedVideoIds] = useState<string[]>([]);
  const [membershipQuantities, setMembershipQuantities] = useState<
    Record<string, number>
  >({});
  const [rewardLedger, setRewardLedger] =
    useState<RewardLedgerEntry[]>(EMPTY_REWARD_LEDGER);
  const [bankAccounts, setBankAccounts] =
    useState<BankAccountSummary[]>(EMPTY_BANK_ACCOUNTS);
  const [withdrawals, setWithdrawals] =
    useState<WithdrawalRequestItem[]>(EMPTY_WITHDRAWALS);
  const [tickets, setTickets] = useState<SupportTicketItem[]>(EMPTY_TICKETS);

  // Hydrate persisted preferences safely after mount
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const savedTheme = localStorage.getItem("rmc_theme");
        if (savedTheme === "light" || savedTheme === "dark") {
          setThemeState(savedTheme);
          document.documentElement.setAttribute("data-theme", savedTheme);
        }
        const savedLang = localStorage.getItem("rmc_lang") as LanguageCode | null;
        if (
          savedLang &&
          ["en", "hi", "ta", "te", "mr", "kn"].includes(savedLang)
        ) {
          setLanguageState(savedLang);
          document.documentElement.setAttribute("lang", savedLang);
        }
        const savedFont = localStorage.getItem("rmc_font") as FontFamilyPref | null;
        if (savedFont && ["default", "arial", "times"].includes(savedFont)) {
          setFontFamilyState(savedFont);
          document.documentElement.setAttribute("data-font", savedFont);
        }
        const savedSize = localStorage.getItem("rmc_text_size") as TextSizePref | null;
        if (
          savedSize &&
          ["small", "medium", "large", "xlarge"].includes(savedSize)
        ) {
          setTextSizeState(savedSize);
          document.documentElement.setAttribute("data-text-size", savedSize);
        }
        const savedAck = localStorage.getItem("rmc_ack_announcements");
        if (savedAck) setAcknowledgedAnnouncementIds(JSON.parse(savedAck));
        const savedBookmarks = localStorage.getItem("rmc_saved_videos");
        if (savedBookmarks) setSavedCampaignIds(JSON.parse(savedBookmarks));
        const savedLikes = localStorage.getItem("rmc_liked_videos");
        if (savedLikes) setLikedCampaignIds(JSON.parse(savedLikes));
        const savedCompleted = localStorage.getItem("rmc_completed_videos");
        if (savedCompleted) setCompletedVideoIds(JSON.parse(savedCompleted));
        if (typeof Notification !== "undefined") {
          setPushPermission(Notification.permission);
        } else {
          setPushPermission("unsupported");
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Online / offline status
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const id = window.requestAnimationFrame(() => setIsOnline(navigator.onLine));
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Supabase Auth listener (Supabase-only backend)
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSupabaseUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSupabaseUser(session?.user ?? null);
        setAuthLoading(false);
        if (session?.access_token) {
          await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accessToken: session.access_token }),
          }).catch(() => {});
        }
      }
    );

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  // PWA install prompt & service worker
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          if (reg.waiting) setWaitingWorker(reg.waiting);
          reg.addEventListener("updatefound", () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener("statechange", () => {
              if (
                newWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                setWaitingWorker(newWorker);
              }
            });
          });
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("rmc_theme", next);
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    document.documentElement.setAttribute("lang", lang);
    try {
      localStorage.setItem("rmc_lang", lang);
    } catch {}
  }, []);

  const t = useCallback((key: string) => translate(language, key), [language]);

  const setFontFamily = useCallback((font: FontFamilyPref) => {
    setFontFamilyState(font);
    document.documentElement.setAttribute("data-font", font);
    try {
      localStorage.setItem("rmc_font", font);
    } catch {}
  }, []);

  const setTextSize = useCallback((size: TextSizePref) => {
    setTextSizeState(size);
    document.documentElement.setAttribute("data-text-size", size);
    try {
      localStorage.setItem("rmc_text_size", size);
    } catch {}
  }, []);

  const requestPushPermission = useCallback(async () => {
    if (typeof Notification === "undefined") return "unsupported" as const;
    const perm = await Notification.requestPermission();
    setPushPermission(perm);

    if (perm === "granted" && "serviceWorker" in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (vapidKey && reg.pushManager) {
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: vapidKey,
          });
          await fetch("/api/notifications/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sub.toJSON()),
          }).catch(() => {});
        }
      } catch {
        // VAPID or push registration optional when unconfigured
      }
    }
    return perm;
  }, []);

  const promptInstallPwa = useCallback(async () => {
    if (!deferredPrompt) {
      setShowInstallHelp(true);
      return "unsupported" as const;
    }
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return choice.outcome === "accepted"
      ? ("installed" as const)
      : ("dismissed" as const);
  }, [deferredPrompt]);

  const applyPwaUpdate = useCallback(() => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
      window.location.reload();
    }
  }, [waitingWorker]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    setSupabaseUser(null);
    setDbProfile(null);
    setIsAdmin(false);
    setAdminRole(null);
    setBankAccounts(EMPTY_BANK_ACCOUNTS);
  }, []);

  const getAccessToken = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  const refreshUserData = useCallback(async () => {
    const token = await getAccessToken();
    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
    try {
      const [meRes, bankRes] = await Promise.all([
        fetch("/api/auth/me", { headers }),
        fetch("/api/account/bank-accounts", { headers }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setIsAdmin(Boolean(me.authenticated && me.isAdmin));
        setAdminRole(me.authenticated ? me.role || null : null);
        if (me.authenticated && me.profile) {
          setDbProfile({
            memberCode: me.profile.memberCode,
            fullName: me.profile.fullName,
            phoneOptional: me.profile.phoneOptional || undefined,
            avatarUrl: me.profile.avatarUrl || undefined,
            kycStatus: me.profile.kycStatus,
            accountStatus: me.profile.accountStatus,
            createdAt: me.profile.createdAt || undefined,
          });
        }
      }
      if (bankRes.ok) {
        const bankData = await bankRes.json();
        if (Array.isArray(bankData.accounts)) {
          setBankAccounts(bankData.accounts);
        }
      }
    } catch {
      // Keep existing state on transient network errors
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (!supabaseUser) return;
    const id = window.requestAnimationFrame(() => {
      void refreshUserData();
    });
    return () => window.cancelAnimationFrame(id);
  }, [supabaseUser, refreshUserData]);

  const acknowledgeAnnouncement = useCallback((id: string) => {
    setAcknowledgedAnnouncementIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem("rmc_ack_announcements", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    void fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    }).catch(() => {});
  }, []);

  const deleteNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    void fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
    void fetch("/api/notifications?all=true", { method: "DELETE" }).catch(
      () => {}
    );
  }, []);

  const toggleLikeCampaign = useCallback((id: string) => {
    setLikedCampaignIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem("rmc_liked_videos", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleSaveCampaign = useCallback((id: string) => {
    setSavedCampaignIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem("rmc_saved_videos", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const markVideoCompletedLocal = useCallback((id: string) => {
    setCompletedVideoIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem("rmc_completed_videos", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const requestLevelSlotLocal = useCallback((planId: string) => {
    const current = membershipQuantities[planId] || 0;
    if (current >= 6) {
      return { ok: false, quantity: current, reason: "Maximum 6 allowed per level." };
    }
    const nextQty = current + 1;
    setMembershipQuantities((prev) => ({ ...prev, [planId]: nextQty }));
    return { ok: true, quantity: nextQty };
  }, [membershipQuantities]);

  const addDemoLedgerEntry = useCallback((entry: RewardLedgerEntry) => {
    setRewardLedger((prev) => [entry, ...prev]);
  }, []);

  const addBankAccountLocal = useCallback((account: BankAccountSummary) => {
    setBankAccounts((prev) => [
      account.isPrimary ? account : { ...account, isPrimary: prev.length === 0 },
      ...prev.map((item) =>
        account.isPrimary ? { ...item, isPrimary: false } : item
      ),
    ]);
  }, []);

  const removeBankAccountLocal = useCallback((id: string) => {
    setBankAccounts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const addWithdrawalLocal = useCallback((req: WithdrawalRequestItem) => {
    setWithdrawals((prev) => [req, ...prev]);
  }, []);

  const addTicketLocal = useCallback((ticket: SupportTicketItem) => {
    setTickets((prev) => [ticket, ...prev]);
  }, []);

  const profile: UserProfile = useMemo(() => {
    if (!supabaseUser) return PREVIEW_PROFILE;
    return {
      userId: supabaseUser.id,
      memberCode: dbProfile?.memberCode || `RMC-${supabaseUser.id.slice(0, 6).toUpperCase()}`,
      email: supabaseUser.email || "",
      emailVerified: Boolean(supabaseUser.email_confirmed_at),
      fullName:
        dbProfile?.fullName ||
        (supabaseUser.user_metadata?.full_name as string) ||
        (supabaseUser.user_metadata?.name as string) ||
        "RMC Member",
      phoneOptional: dbProfile?.phoneOptional,
      avatarUrl:
        dbProfile?.avatarUrl ||
        (supabaseUser.user_metadata?.avatar_url as string) ||
        undefined,
      accountStatus: dbProfile?.accountStatus || "active",
      kycStatus: dbProfile?.kycStatus || "not_started",
      createdAt: dbProfile?.createdAt || supabaseUser.created_at || new Date().toISOString(),
      isDemo: false,
    };
  }, [supabaseUser, dbProfile]);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      setTheme,
      language,
      setLanguage,
      t,
      fontFamily,
      setFontFamily,
      textSize,
      setTextSize,
      isOnline,
      supabaseReady,
      authLoading,
      supabaseUser,
      profile,
      isAuthenticated: Boolean(supabaseUser),
      isAdmin,
      adminRole,
      signOut,
      getAccessToken,
      refreshUserData,
      pushPermission,
      requestPushPermission,
      canInstallPwa: Boolean(deferredPrompt),
      promptInstallPwa,
      showInstallHelp,
      setShowInstallHelp,
      pwaUpdateReady: Boolean(waitingWorker),
      applyPwaUpdate,
      announcements: PREVIEW_ANNOUNCEMENTS,
      acknowledgedAnnouncementIds,
      acknowledgeAnnouncement,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      clearAllNotifications,
      likedCampaignIds,
      toggleLikeCampaign,
      savedCampaignIds,
      toggleSaveCampaign,
      completedVideoIds,
      markVideoCompletedLocal,
      membershipQuantities,
      requestLevelSlotLocal,
      rewardLedger,
      addDemoLedgerEntry,
      bankAccounts,
      addBankAccountLocal,
      removeBankAccountLocal,
      withdrawals,
      addWithdrawalLocal,
      tickets,
      addTicketLocal,
    }),
    [
      theme,
      toggleTheme,
      setTheme,
      language,
      setLanguage,
      t,
      fontFamily,
      setFontFamily,
      textSize,
      setTextSize,
      isOnline,
      supabaseReady,
      authLoading,
      supabaseUser,
      profile,
      isAdmin,
      adminRole,
      signOut,
      getAccessToken,
      refreshUserData,
      pushPermission,
      requestPushPermission,
      deferredPrompt,
      promptInstallPwa,
      showInstallHelp,
      waitingWorker,
      applyPwaUpdate,
      acknowledgedAnnouncementIds,
      acknowledgeAnnouncement,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      clearAllNotifications,
      likedCampaignIds,
      toggleLikeCampaign,
      savedCampaignIds,
      toggleSaveCampaign,
      completedVideoIds,
      markVideoCompletedLocal,
      membershipQuantities,
      requestLevelSlotLocal,
      rewardLedger,
      addDemoLedgerEntry,
      bankAccounts,
      addBankAccountLocal,
      removeBankAccountLocal,
      withdrawals,
      addWithdrawalLocal,
      tickets,
      addTicketLocal,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
}
