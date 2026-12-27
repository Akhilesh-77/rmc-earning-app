"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from "firebase/auth";
import { getFirebaseClientAuth, isFirebaseClientConfigured } from "@/lib/firebase/client";
import type { LanguageCode } from "@/config/site";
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

type Theme = "dark" | "light";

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
  isOnline: boolean;
  firebaseReady: boolean;
  authLoading: boolean;
  firebaseUser: User | null;
  profile: UserProfile;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  // PWA install & update
  canInstallPwa: boolean;
  promptInstallPwa: () => Promise<"installed" | "dismissed" | "unsupported">;
  showInstallHelp: boolean;
  setShowInstallHelp: (open: boolean) => void;
  pwaUpdateReady: boolean;
  applyPwaUpdate: () => void;
  // Local interactive preview state (never claims fake live payouts)
  announcements: AnnouncementItem[];
  acknowledgedAnnouncementIds: string[];
  acknowledgeAnnouncement: (id: string) => void;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  likedCampaignIds: string[];
  toggleLikeCampaign: (id: string) => void;
  savedCampaignIds: string[];
  toggleSaveCampaign: (id: string) => void;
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
  const [theme, setThemeState] = useState<Theme>("dark");
  const [language, setLanguageState] = useState<LanguageCode>("en");
  const [isOnline, setIsOnline] = useState(true);
  const firebaseReady = isFirebaseClientConfigured();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(firebaseReady);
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
  const [rewardLedger, setRewardLedger] =
    useState<RewardLedgerEntry[]>(EMPTY_REWARD_LEDGER);
  const [bankAccounts, setBankAccounts] =
    useState<BankAccountSummary[]>(EMPTY_BANK_ACCOUNTS);
  const [withdrawals, setWithdrawals] =
    useState<WithdrawalRequestItem[]>(EMPTY_WITHDRAWALS);
  const [tickets, setTickets] = useState<SupportTicketItem[]>(EMPTY_TICKETS);

  // Initialize theme & language from localStorage after mount (prevents SSR mismatch)
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const savedTheme = localStorage.getItem("rmc_theme");
        if (savedTheme === "light" || savedTheme === "dark") {
          setThemeState(savedTheme);
          document.documentElement.setAttribute("data-theme", savedTheme);
        } else {
          document.documentElement.setAttribute("data-theme", "dark");
        }
        const savedLang = localStorage.getItem("rmc_lang") as LanguageCode | null;
        if (savedLang && ["en", "hi", "ta", "te", "mr"].includes(savedLang)) {
          setLanguageState(savedLang);
        }
        const savedAck = localStorage.getItem("rmc_ack_announcements");
        if (savedAck) setAcknowledgedAnnouncementIds(JSON.parse(savedAck));
        const savedBookmarks = localStorage.getItem("rmc_saved_videos");
        if (savedBookmarks) setSavedCampaignIds(JSON.parse(savedBookmarks));
        const savedLikes = localStorage.getItem("rmc_liked_videos");
        if (savedLikes) setLikedCampaignIds(JSON.parse(savedLikes));
      } catch {
        // Ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Online / offline status listener
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const id = window.requestAnimationFrame(() => {
      setIsOnline(navigator.onLine);
    });
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const auth = getFirebaseClientAuth();
    if (!auth) {
      return;
    }
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthLoading(false);
      if (user) {
        try {
          const idToken = await user.getIdToken();
          await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken }),
          });
        } catch {
          // Session cookie sync optional when offline
        }
      }
    });
    return () => unsub();
  }, []);

  // PWA install prompt & service worker registration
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
        .catch(() => {
          // SW registration errors do not block app usage
        });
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
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("rmc_lang", lang);
    } catch {
      // ignore
    }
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
    const auth = getFirebaseClientAuth();
    if (auth) {
      await firebaseSignOut(auth);
    }
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    setFirebaseUser(null);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  }, [firebaseUser]);

  const acknowledgeAnnouncement = useCallback((id: string) => {
    setAcknowledgedAnnouncementIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem("rmc_ack_announcements", JSON.stringify(next));
      } catch {
        // ignore
      }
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
  }, []);

  const toggleLikeCampaign = useCallback((id: string) => {
    setLikedCampaignIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem("rmc_liked_videos", JSON.stringify(next));
      } catch {
        // ignore
      }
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
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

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
    if (!firebaseUser) return PREVIEW_PROFILE;
    return {
      userId: firebaseUser.uid,
      memberCode: `RMC-${firebaseUser.uid.slice(0, 6).toUpperCase()}`,
      email: firebaseUser.email || "",
      emailVerified: firebaseUser.emailVerified,
      fullName: firebaseUser.displayName || "RMC Member",
      avatarUrl: firebaseUser.photoURL || undefined,
      accountStatus: "active",
      kycStatus: "not_started",
      createdAt:
        firebaseUser.metadata.creationTime || new Date().toISOString(),
      isDemo: false,
    };
  }, [firebaseUser]);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      setTheme,
      language,
      setLanguage,
      isOnline,
      firebaseReady,
      authLoading,
      firebaseUser,
      profile,
      isAuthenticated: Boolean(firebaseUser),
      signOut,
      getIdToken,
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
      likedCampaignIds,
      toggleLikeCampaign,
      savedCampaignIds,
      toggleSaveCampaign,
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
      isOnline,
      firebaseReady,
      authLoading,
      firebaseUser,
      profile,
      signOut,
      getIdToken,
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
      likedCampaignIds,
      toggleLikeCampaign,
      savedCampaignIds,
      toggleSaveCampaign,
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
