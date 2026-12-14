import Link from "next/link";
import { PartnerAuthShell } from "../_components/auth-shell";
import LoadingPartner from "../loading";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isPartnerSubdomain, partnerDashboardData, partnerPublicConfig } from "@/lib/partner";
import { partnerPath } from "@/lib/partner-shared";
import { PartnerSignupClient } from "./signup-ui";

export const metadata = { title: "Create an account" };

export default function PartnerSignupPage() {
  return (
    <Suspense fallback={<LoadingPartner />}>
      <SignupGate />
    </Suspense>
  );
}

async function SignupGate() {
  const [isSub, me, cfg] = await Promise.all([isPartnerSubdomain(), partnerDashboardData(), partnerPublicConfig()]);
  if (me.signedIn) {
    redirect(partnerPath(me.payload?.registered ? "/dashboard" : "/onboarding", isSub));
  }
  if (!cfg.enabled) {
    return (
      <PartnerAuthShell
        isSubdomain={isSub}
        title="Registration is paused"
        subtitle="You can still sign in with an existing partner account."
      >
        <Link href={partnerPath("/login", isSub)} className="hub-btn w-full">
          Log in
        </Link>
      </PartnerAuthShell>
    );
  }
  return <PartnerSignupClient isSubdomain={isSub} />;
}
