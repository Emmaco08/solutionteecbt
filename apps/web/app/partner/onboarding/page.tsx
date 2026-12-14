import LoadingPartner from "../loading";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isPartnerSubdomain, partnerDashboardData } from "@/lib/partner";
import { partnerPath } from "@/lib/partner-shared";
import { PartnerOnboardingClient } from "./onboarding-ui";

export const metadata = { title: "Complete your profile" };

export default function PartnerOnboardingPage() {
  return (
    <Suspense fallback={<LoadingPartner />}>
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
