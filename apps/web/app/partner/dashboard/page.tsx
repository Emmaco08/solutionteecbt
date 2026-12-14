import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isPartnerSubdomain, partnerDashboardData } from "@/lib/partner";
import { partnerPath } from "@/lib/partner-shared";
import { PartnerDashboardClient } from "./dashboard-ui";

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
    <div className="min-h-dvh bg-[#F4F6FA]">
      <div className="h-16 border-b border-[#DCE2EB] bg-white" />
      <div className="st-wrap space-y-5 py-8">
        <div className="grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
          <div className="h-56 animate-pulse rounded-3xl bg-[#DCE2EB]" />
          <div className="h-56 animate-pulse rounded-3xl bg-[#DCE2EB]" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#DCE2EB]" />
          ))}
        </div>
      </div>
    </div>
  );
}
