import Link from "next/link";
import { Film } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageTitleBar, RmcImage, StatusPill } from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";

export default function TutorialPage() {
  return (
    <AppShell>
      <PageTitleBar title="How to Use RMC" backHref="/home" />

      <div className="rmc-surface overflow-hidden rounded-3xl">
        <div className="relative flex aspect-video w-full flex-col items-center justify-center bg-[#111521] p-6 text-center">
          <RmcImage
            src={BRAND_ASSETS.logoRound}
            alt="RMC Logo"
            className="mb-3 h-16 w-16 opacity-90"
          />
          <StatusPill label="Video coming soon" tone="cyan" />
          <p className="m-0 mt-3 max-w-sm text-sm font-semibold text-white">
            Official walkthrough player is ready. Upload the approved RMC tutorial video in Admin once produced.
          </p>
        </div>

        <div className="space-y-3 p-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-start gap-2.5">
            <Film className="mt-0.5 h-4 w-4 shrink-0 text-[#00D5E8]" />
            <div>
              <p className="m-0 font-bold text-[var(--text-primary)]">
                Quick guide
              </p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>Sign in with Google or email OTP.</li>
                <li>Review and accept the draft User Agreement and Privacy Policy.</li>
                <li>Browse funded clips on the Watch page.</li>
                <li>Track verified ledger entries on Earnings.</li>
                <li>Use separate wallet buckets and verified bank accounts for withdrawals.</li>
              </ol>
            </div>
          </div>
          <Link
            href="/watch"
            className="rmc-gradient-btn inline-flex rounded-xl px-4 py-2 text-xs font-semibold"
          >
            Go to Watch
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
