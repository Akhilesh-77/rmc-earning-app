import { AppShell } from "@/components/layout/AppShell";
import { EmptyStateCard, PageTitleBar } from "@/components/shared/UiPrimitives";
import { ACCOUNT_ICON_ASSETS } from "@/config/assets";

export default function MembershipHistoryPage() {
  return (
    <AppShell>
      <PageTitleBar title="Membership History" backHref="/account" />
      <EmptyStateCard
        icon={ACCOUNT_ICON_ASSETS.membershipHistory}
        title="No membership changes recorded yet."
        actionLabel="Browse Plans"
        actionHref="/levels"
      />
    </AppShell>
  );
}
