import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isPartnerSubdomain, partnerDashboardData } from "@/lib/partner";
import { partnerPath } from "@/lib/partner-shared";
import { PartnerOnboardingClient } from "./onboarding-ui";

export default function PartnerOnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#06132B]" />}>
      <OnboardingGate />
    </Suspense>
  );
}

async function OnboardingGate() {
  const [isSub, me] = await Promise.all([isPartnerSubdomain(), partnerDashboardData()]);
  if (!me.signedIn) redirect(partnerPath("/login", isSub));
  if (me.payload?.registered) redirect(partnerPath("/dashboard", isSub));
  return <PartnerOnboardingClient isSubdomain={isSub} defaultName={me.userName} email={me.userEmail} />;
}
