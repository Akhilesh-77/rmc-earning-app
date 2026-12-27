import { AppShell } from "@/components/layout/AppShell";
import { EmptyStateCard, PageTitleBar } from "@/components/shared/UiPrimitives";
import { ACCOUNT_ICON_ASSETS } from "@/config/assets";

export default function PaymentHistoryPage() {
  return (
    <AppShell>
      <PageTitleBar title="Payment History" backHref="/wallet" />
      <EmptyStateCard
        icon={ACCOUNT_ICON_ASSETS.paymentHistory}
        title="No confirmed payments recorded yet."
        actionLabel="Back to Wallet"
        actionHref="/wallet"
      />
    </AppShell>
  );
}
