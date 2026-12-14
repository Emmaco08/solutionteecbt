import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isPartnerSubdomain, partnerDashboardData } from "@/lib/partner";
import { partnerPath } from "@/lib/partner-shared";
import { PartnerSignupClient } from "./signup-ui";

export default function PartnerSignupPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#06132B]" />}>
      <SignupGate />
    </Suspense>
  );
}

async function SignupGate() {
  const [isSub, me] = await Promise.all([isPartnerSubdomain(), partnerDashboardData()]);
  if (me.signedIn) {
    redirect(partnerPath(me.payload?.registered ? "/dashboard" : "/onboarding", isSub));
  }
  return <PartnerSignupClient isSubdomain={isSub} />;
}
