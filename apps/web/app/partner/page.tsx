import { Suspense } from "react";
import { isPartnerSubdomain, partnerPublicConfig } from "@/lib/partner";
import { PartnerNav } from "./_components/nav";
import { PartnerHero } from "./_components/hero";
import { EarningsCalculator } from "./_components/calculator";
import { BonusPerks, FinalCta, HowItWorks, PartnerFaq, PartnerFooter, TrustStrip, WhoCanJoin } from "./_components/sections";

export default function PartnerLandingPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#06132B]" />}>
      <PartnerLandingContent />
    </Suspense>
  );
}

async function PartnerLandingContent() {
  const [cfg, isSub] = await Promise.all([partnerPublicConfig(), isPartnerSubdomain()]);
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <PartnerNav isSubdomain={isSub} />
      <main>
        <PartnerHero cfg={cfg} isSubdomain={isSub} />
        <TrustStrip cfg={cfg} />
        <HowItWorks cfg={cfg} />
        <EarningsCalculator cfg={cfg} isSubdomain={isSub} />
        <WhoCanJoin />
        <BonusPerks cfg={cfg} />
        <PartnerFaq cfg={cfg} />
        <FinalCta isSubdomain={isSub} />
      </main>
      <PartnerFooter isSubdomain={isSub} />
    </div>
  );
}
