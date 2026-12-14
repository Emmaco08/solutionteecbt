import LoadingPartner from "../loading";
import { Suspense } from "react";
import { isPartnerSubdomain } from "@/lib/partner";
import { PartnerForgotClient } from "./forgot-ui";

export const metadata = { title: "Reset password" };

export default function PartnerForgotPage() {
  return (
    <Suspense fallback={<LoadingPartner />}>
      <ForgotWrap />
    </Suspense>
  );
}

async function ForgotWrap() {
  const isSub = await isPartnerSubdomain();
  return <PartnerForgotClient isSubdomain={isSub} />;
}
