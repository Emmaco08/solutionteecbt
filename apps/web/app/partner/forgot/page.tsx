import { Suspense } from "react";
import { isPartnerSubdomain } from "@/lib/partner";
import { PartnerForgotClient } from "./forgot-ui";

export default function PartnerForgotPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#06132B]" />}>
      <ForgotWrap />
    </Suspense>
  );
}

async function ForgotWrap() {
  const isSub = await isPartnerSubdomain();
  return <PartnerForgotClient isSubdomain={isSub} />;
}
