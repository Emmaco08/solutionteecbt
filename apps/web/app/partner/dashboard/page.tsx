import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isPartnerSubdomain, partnerDashboardData } from "@/lib/partner";
import { partnerPath } from "@/lib/partner-shared";
import { PartnerDashboardClient } from "./dashboard-ui";

export const metadata = { title: "Dashboard" };

export default function PartnerDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardGate />
    </Suspense>
  );
}

async function DashboardGate() {
  const [isSub, me] = await Promise.all([isPartnerSubdomain(), partnerDashboardData()]);
  if (!me.signedIn) redirect(partnerPath("/login", isSub));
  if (!me.payload?.registered || !me.payload.partner || !me.payload.settings || !me.payload.summary) {
    redirect(partnerPath("/onboarding", isSub));
  }
  return (
    <PartnerDashboardClient
      isSubdomain={isSub}
      data={{
        partner: me.payload.partner,
        settings: me.payload.settings,
        summary: me.payload.summary,
        referrals: me.payload.referrals ?? [],
        ledger: me.payload.ledger ?? [],
        withdrawals: me.payload.withdrawals ?? [],
      }}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="h-16 border-b border-border bg-card" />
      <div className="hub-wrap space-y-5 py-10" role="status">
        <span className="sr-only">Loading dashboard…</span>
        <div className="h-14 w-60 rounded-2xl bg-muted motion-safe:animate-pulse" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-80 motion-safe:animate-pulse rounded-3xl bg-muted" />
          <div className="h-80 motion-safe:animate-pulse rounded-3xl bg-muted" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 motion-safe:animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      </div>
    </div>
  );
}
