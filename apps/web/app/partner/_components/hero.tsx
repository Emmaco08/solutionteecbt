import { HeroMotion, Count } from "./effects";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calculator, CheckCircle, GraduationCap, Handshake, Wallet } from "@phosphor-icons/react/ssr";

import { fillPartnerText } from "@/lib/partner-cms";
import { partnerPath, type PartnerPublicConfig } from "@/lib/partner-shared";

export function Portrait({
  rate,
  studentsLabel = "Active students",
  studentsCount = 100,
  rewardsLabel = "Activation rewards",
}: {
  rate?: number | null;
  studentsLabel?: string;
  studentsCount?: number;
  rewardsLabel?: string;
}) {
  return (
    <div className="hub-portrait" aria-hidden="true">
      <div className="hub-sun" />
      <svg className="absolute -left-[4%] top-[9%] w-[36%]" viewBox="0 0 200 146" fill="none">
        <path
          d="M3 143C22 76 134 126 105 72C81 31 21 136 150 40"
          stroke="#568ede"
          strokeWidth="2.4"
          strokeDasharray="6 7"
          strokeLinecap="round"
        />
        <g className="hub-plane">
          <path d="M123 23L195 4L164 71L154 41Z" fill="#2869cc" />
          <path d="M154 41L195 4L160 47L143 60L147 37L195 4Z" fill="#164180" />
          <path d="M147 37L195 4L154 41L143 60Z" fill="#a5c9ff" />
        </g>
      </svg>
      <svg
        viewBox="0 0 60 60"
        className="absolute right-[20%] top-[5%] w-[10%]"
        fill="none"
        stroke="#f2b233"
        strokeWidth="6"
        strokeLinecap="round"
      >
        <path d="M7 30L12 6M22 38L44 15M29 53L56 47" />
      </svg>
      <Image
        src="/partner-educator.webp"
        width={1254}
        height={1254}
        alt=""
        loading="eager"
        fetchPriority="high"
        unoptimized
        className="absolute bottom-0 left-[2%] w-[96%]"
      />
      {rate != null && (
        <>
          <div className="hub-example hub-students">
            <span>
              <GraduationCap size="1.7em" weight="fill" />
            </span>
            <div>
              {studentsLabel}
              <strong>
                <Count value={studentsCount} />
              </strong>
            </div>
          </div>
          <div className="hub-example hub-rewards">
            <span>
              <Wallet size="1.65em" weight="fill" />
            </span>
            <div>
              {rewardsLabel}
              <strong>
                <Count value={rate * studentsCount} money />
              </strong>
            </div>
            <svg viewBox="0 0 64 34" width="4em" fill="none">
              <path
                className="hub-chart"
                d="M2 32L14 21L24 25L36 12L46 16L61 2M51 2H61V12"
                stroke="#14925a"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </>
      )}
    </div>
  );
}

export function PartnerHero({ cfg, isSubdomain }: { cfg: PartnerPublicConfig; isSubdomain: boolean }) {
  const rate = cfg.enabled && cfg.show_rates_public ? cfg.per_student_kobo : null;
  const h = cfg.cms.hero;
  const subtitleText = fillPartnerText(rate != null ? h.subtitle : h.subtitleHiddenRates, cfg);
  const secondaryHref = cfg.cms.sections.calculator
    ? "#calculator"
    : cfg.cms.sections.payouts
      ? "#payouts"
      : cfg.cms.sections.how
        ? "#how-it-works"
        : null;

  return (
    <HeroMotion>
      <div className="hub-wrap hub-hero">
        <div className="hub-copy">
          {h.badge.trim() ? (
            <div className="hub-tag">
              <Handshake size={20} weight="duotone" /> {fillPartnerText(h.badge, cfg)}
            </div>
          ) : null}
          <h1>
            <span>{fillPartnerText(h.headline, cfg)}</span>
            {(h.highlightBefore || h.highlightWord || h.highlightAfter) && (
              <span className="text-[var(--hub-blue)]">
                {h.highlightBefore ? `${fillPartnerText(h.highlightBefore, cfg)} ` : ""}
                {h.highlightWord ? (
                  <span className="relative inline-block">
                    {fillPartnerText(h.highlightWord, cfg)}
                    <svg className="hub-underline" viewBox="0 0 310 22" fill="none" aria-hidden="true">
                      <path
                        d="M4 17Q129 -8 304 12Q175 4 42 19"
                        stroke="#f2b233"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                ) : null}
                {h.highlightAfter ? ` ${fillPartnerText(h.highlightAfter, cfg)}` : ""}
              </span>
            )}
          </h1>
          <p className="max-w-[520px] text-muted-foreground">{subtitleText}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link className="hub-btn hub-large" href={partnerPath(cfg.enabled ? "/signup" : "/login", isSubdomain)}>
              {cfg.enabled ? h.primaryCta : cfg.cms.nav.loginLabel} <ArrowRight size={20} weight="bold" />
            </Link>
            {secondaryHref && (
              <a className="hub-btn hub-large hub-outline" href={secondaryHref}>
                <Calculator size={20} weight="duotone" />
                {rate ? h.secondaryCta : h.secondaryCtaHiddenRates}
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
            {cfg.enabled
              ? h.checks.map((item) => (
                  <span className="flex items-center gap-1.5" key={item}>
                    <CheckCircle className="text-success" size={18} weight="fill" />
                    {fillPartnerText(item, cfg)}
                  </span>
                ))
              : h.pausedNotice}
          </div>
        </div>
        <Portrait
          rate={rate}
          studentsLabel={h.portraitStudentsLabel}
          studentsCount={h.portraitStudentsCount}
          rewardsLabel={h.portraitRewardsLabel}
        />
      </div>
    </HeroMotion>
  );
}
