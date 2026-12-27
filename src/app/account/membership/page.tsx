import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyStateCard, PageTitleBar, PreviewNotice } from "@/components/shared/UiPrimitives";
import { ACCOUNT_ICON_ASSETS } from "@/config/assets";

export default function MembershipPage() {
  return (
    <AppShell>
      <PageTitleBar title="My Membership" backHref="/account" />
      <PreviewNotice text="Multiple memberships are supported in the database schema. Live plan purchases remain disabled while L1–L14 are draft proposals." />
      <EmptyStateCard
        icon={ACCOUNT_ICON_ASSETS.membership}
        title="You do not have an active membership yet."
        actionLabel="Explore RMC Levels"
        actionHref="/levels"
      />
      <div className="mt-4 text-center">
        <Link
          href="/account/membership-history"
          className="text-xs font-semibold text-[#00D5E8]"
        >
          View Membership History
        </Link>
      </div>
    </AppShell>
  );
}
