import "./landing.css";
import { SharingTools, StudentBenefits } from "./_components/benefits";
import LoadingPartner from "./loading";
import { Suspense } from "react";
import { isPartnerSubdomain, partnerPublicConfig } from "@/lib/partner";
import { PartnerNav } from "./_components/nav";
import { PartnerHero } from "./_components/hero";
import { EarningsCalculator } from "./_components/calculator";
import {
  AnnouncementBar,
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
  const show = cfg.cms.sections;
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <AnnouncementBar cfg={cfg} />
      <PartnerNav enabled={cfg.enabled} isSubdomain={isSub} cms={cfg.cms} />
      <main>
        {show.hero && <PartnerHero cfg={cfg} isSubdomain={isSub} />}
        {show.trust && <TrustStrip cfg={cfg} />}
        {show.how && <HowItWorks cfg={cfg} />}
        {show.payouts && <HowPayoutsWork cfg={cfg} />}
        {show.calculator && <EarningsCalculator cfg={cfg} isSubdomain={isSub} />}
        {show.bonus && <BonusPerks cfg={cfg} />}
        {show.whoCanJoin && <WhoCanJoin cfg={cfg} />}
        {show.studentBenefits && <StudentBenefits cfg={cfg} />}
        {show.sharingTools && <SharingTools cfg={cfg} />}
        {show.faq && <PartnerFaq cfg={cfg} />}
        {cfg.enabled && show.finalCta && <FinalCta cfg={cfg} isSubdomain={isSub} />}
      </main>
      <PartnerFooter enabled={cfg.enabled} isSubdomain={isSub} cfg={cfg} />
    </div>
  );
}
