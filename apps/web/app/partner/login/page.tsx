import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isPartnerSubdomain, partnerDashboardData } from "@/lib/partner";
import { partnerPath } from "@/lib/partner-shared";
import { PartnerLoginClient } from "./login-ui";

export default function PartnerLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#06132B]" />}>
      <LoginGate searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginGate({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [isSub, me, params] = await Promise.all([isPartnerSubdomain(), partnerDashboardData(), searchParams]);
  if (me.signedIn) {
    redirect(partnerPath(me.payload?.registered ? "/dashboard" : "/onboarding", isSub));
  }
  const initialError = params.error === "oauth" ? "Google sign-in did not finish. Try again, or log in with email and password." : undefined;
  return <PartnerLoginClient isSubdomain={isSub} initialError={initialError} />;
}
