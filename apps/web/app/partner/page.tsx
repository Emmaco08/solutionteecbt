import "./landing.css";
import { SharingTools, StudentBenefits } from "./_components/benefits";
import LoadingPartner from "./loading";
import { Suspense } from "react";
import { isPartnerSubdomain, partnerPublicConfig } from "@/lib/partner";
import { PartnerNav } from "./_components/nav";
import { PartnerHero } from "./_components/hero";
import { EarningsCalculator } from "./_components/calculator";
import {
  BonusPerks,
  FinalCta,
  HowItWorks,
  HowPayoutsWork,
  PartnerFaq,
  PartnerFooter,
  TrustStrip,
  WhoCanJoin,
} from "./_components/sections";

export default function PartnerLandingPage() {
  return (
    <Suspense fallback={<LoadingPartner />}>
      <PartnerLandingContent />
    </Suspense>
  );
}

async function PartnerLandingContent() {
  const [cfg, isSub] = await Promise.all([partnerPublicConfig(), isPartnerSubdomain()]);
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <PartnerNav enabled={cfg.enabled} isSubdomain={isSub} />
      <main>
        <PartnerHero cfg={cfg} isSubdomain={isSub} />
        <TrustStrip cfg={cfg} />
        <HowItWorks cfg={cfg} />
        <HowPayoutsWork cfg={cfg} />
        <EarningsCalculator cfg={cfg} isSubdomain={isSub} />
        <BonusPerks cfg={cfg} />
        <WhoCanJoin />
        <StudentBenefits />
        <SharingTools />
        <PartnerFaq cfg={cfg} />
        {cfg.enabled && <FinalCta isSubdomain={isSub} />}
      </main>
      <PartnerFooter enabled={cfg.enabled} isSubdomain={isSub} />
    </div>
  );
}
