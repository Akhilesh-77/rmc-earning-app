import { AppShell } from "@/components/layout/AppShell";
import { EmptyStateCard, PageTitleBar } from "@/components/shared/UiPrimitives";
import { ACCOUNT_ICON_ASSETS } from "@/config/assets";

export default function TransactionHistoryPage() {
  return (
    <AppShell>
      <PageTitleBar title="Transaction History" backHref="/wallet" />
      <EmptyStateCard
        icon={ACCOUNT_ICON_ASSETS.transactionHistory}
        title="No wallet transactions recorded yet."
        actionLabel="Back to Wallet"
        actionHref="/wallet"
      />
    </AppShell>
  );
}
