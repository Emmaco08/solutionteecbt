"use client";
import Image from "next/image";
import Link from "next/link";
import { useScroll, useSpring, useTransform, motion } from "motion/react";
import { useRef, useState } from "react";
import { Count, Reveal } from "./effects";
import {
  ArrowRight,
  Bank,
  PaperPlaneTilt,
  CheckCircle,
  Checks,
  ArrowUpRight,
  EnvelopeSimple,
  ChalkboardTeacher,
  Crown,
  Desktop,
  Gift,
  GraduationCap,
  Megaphone,
  Plus,
  ShareNetwork,
  UserPlus,
  UsersThree,
} from "@phosphor-icons/react";
import { naira } from "@/lib/money";
import { fillPartnerText } from "@/lib/partner-cms";
import { partnerPath, type PartnerPublicConfig } from "@/lib/partner-shared";
import { Brand } from "./brand";

type Config = { cfg: PartnerPublicConfig };

export function AnnouncementBar({ cfg }: Config) {
  const a = cfg.cms.announcement;
  if (!a.on || !a.text.trim()) return null;
  const text = fillPartnerText(a.text, cfg);
  const hasLink = Boolean(a.linkUrl);
  const external = a.linkUrl.startsWith("https://");

  return (
    <div className="hub-announcement">
      <div className="hub-wrap flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2.5 text-center text-xs font-bold sm:text-sm">
        <Megaphone size={16} weight="fill" className="shrink-0 text-[#ffd37b]" />
        <span>{text}</span>
        {hasLink && (
          <a
            href={a.linkUrl}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
            className="inline-flex items-center gap-1 text-[#ffd37b] underline underline-offset-2 hover:text-white"
          >
            {a.linkLabel.trim() || "Learn more"}
            <ArrowRight size={14} weight="bold" />
          </a>
        )}
      </div>
    </div>
  );
}

export function TrustStrip({ cfg }: Config) {
  const t = cfg.cms.trust;
  return (
    <section className="hub-trust border-y border-border bg-card">
      <div className="hub-wrap flex flex-col items-center justify-between gap-7 py-8 lg:flex-row lg:py-10">
        <div className="flex items-center gap-5 sm:gap-9">
          {["JAMB", "WAEC", "NECO"].map((name) => (
            <div key={name} className="flex items-center gap-2 text-sm font-bold sm:text-lg">
              {cfg.examLogos && (
                <Image
                  src={`/brand/exam-bodies/${name.toLowerCase()}.png`}
                  alt=""
                  width={44}
                  height={44}
                  className="size-8 object-contain sm:size-11 dark:rounded-full dark:bg-white dark:p-1"
                />
              )}
              {name}
            </div>
          ))}
        </div>
        <div className="flex flex-1 justify-evenly text-center max-lg:w-full lg:ml-6 lg:border-l">
          {(
            [
              [cfg.stats.questions, t.questionsLabel, true],
              [cfg.stats.subjects, t.subjectsLabel, false],
              [cfg.stats.study_items, t.studyItemsLabel, true],
            ] as const
          ).map(([n, label, plus]) => (
            <div key={label}>
              <strong className="block text-xl tracking-tight sm:text-2xl">
                <Count value={Number(n)} />
                {plus && "+"}
              </strong>
              <span className="text-xs text-muted-foreground sm:text-sm">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEP_ICONS = [UserPlus, ShareNetwork, Bank] as const;

export function HowItWorks({ cfg }: Config) {
  const h = cfg.cms.how;
  const stages = h.steps.map((st, idx) => ({
    title: fillPartnerText(st.title, cfg),
    body: fillPartnerText(st.body, cfg),
    icon: STEP_ICONS[idx]!,
  }));
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 90%", "center 48%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 85, damping: 22 });
  const left = useTransform(progress, [0, 1], ["5%", "95%"]);
  return (
    <section id="how-it-works" className="hub-wrap st-sec">
      <Reveal className="text-center">
        {h.kicker && <p className="hub-kicker">{fillPartnerText(h.kicker, cfg)}</p>}
        <h2 className="hub-heading">
          {fillPartnerText(h.heading, cfg)}{" "}
          {h.headingAccent && <em>{fillPartnerText(h.headingAccent, cfg)}</em>}
        </h2>
      </Reveal>
      <div ref={ref} className="hub-steps">
        <div className="hub-track motion-reduce:hidden" aria-hidden>
          <motion.div style={{ scaleX: progress }} />
          <motion.span style={{ left }}>
            <PaperPlaneTilt size={25} weight="fill" />
          </motion.span>
        </div>
        {stages.map(({ title, body, icon: Icon }, i) => (
          <Reveal key={`${i}-${title}`} index={i} className="hub-step">
            <div className="hub-model" aria-hidden>
              {i === 0 ? (
                <div className="hub-pass">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Image src="/brand/favicon.svg" width={24} height={24} alt="" /> SolutionTee
                  </div>
                  <p className="mt-3 mb-1 text-[.85em] text-slate-500">{h.sampleCodeLabel}</p>
                  <strong className="block font-mono text-[1.65em] tracking-wide text-[#195bc7]">{h.sampleCode}</strong>
                  <span>
                    <CheckCircle weight="fill" />
                  </span>
                </div>
              ) : i === 1 ? (
                <div className="hub-chat">
                  <div>{h.chatQuestion}</div>
                  <div>
                    {h.chatReplyLine1}
                    <br />
                    {h.chatReplyLine2} <b>{h.sampleCode}</b> <Checks weight="bold" />
                  </div>
                </div>
              ) : (
                <div className="hub-bank">
                  <div>
                    <Bank size="1.8em" weight="duotone" />
                    <strong>{h.bankTitle}</strong>
                  </div>
                  <div>
                    <CheckCircle size="1.5em" weight="fill" /> {h.bankBadge}
                  </div>
                </div>
              )}
            </div>
            <div className="hub-step-copy">
              <div className="flex items-center gap-2 font-bold text-[var(--hub-blue)] text-sm">
                <Icon weight="duotone" size={22} /> Step 0{i + 1}
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const PRINCIPLE_ICONS = [GraduationCap, Crown, UsersThree] as const;

export function HowPayoutsWork({ cfg }: Config) {
  const p = cfg.cms.payouts;
  const rate = cfg.enabled && cfg.show_rates_public ? cfg.per_student_kobo : null;
  const bonus = cfg.premium_commission;
  const perUpgrade =
    bonus.enabled && bonus.value
      ? bonus.mode === "fixed"
        ? bonus.value
        : Math.round((cfg.sample_plan_kobo * bonus.value) / 100)
      : 0;
  const n1 = Math.max(1, Number(p.workedStep1Number.replace(/\D/g, "")) || 100);
  const n2 = Math.max(1, Number(p.workedStep2Number.replace(/\D/g, "")) || 20);
  const activationTotal = rate ? rate * n1 : null;
  const premiumTotal = perUpgrade > 0 ? perUpgrade * n2 : null;

  return (
    <section id="payouts" className="hub-payouts st-sec">
      <div className="hub-wrap">
        <Reveal className="text-center">
          {p.kicker && <p className="hub-kicker">{fillPartnerText(p.kicker, cfg)}</p>}
          <h2 className="hub-heading">
            {fillPartnerText(p.heading, cfg)}{" "}
            {p.headingAccent && <em>{fillPartnerText(p.headingAccent, cfg)}</em>}
          </h2>
          {p.lead && <p className="hub-lead mx-auto max-w-2xl">{fillPartnerText(p.lead, cfg)}</p>}
        </Reveal>

        <div className="hub-principles">
          {p.principles.map((item, i) => {
            const Icon = PRINCIPLE_ICONS[i]!;
            return (
              <Reveal key={`${i}-${item.title}`} index={i} className="hub-principle">
                <div className="flex items-center justify-between gap-3">
                  <span className="hub-principle-icon">
                    <Icon size={24} weight="duotone" />
                  </span>
                  <span className="font-mono text-xs font-bold tracking-widest text-muted-foreground">0{i + 1}</span>
                </div>
                <h3>{fillPartnerText(item.title, cfg)}</h3>
                <p className="hub-principle-lead">{fillPartnerText(item.lead, cfg)}</p>
                <p className="hub-principle-detail">{fillPartnerText(item.detail, cfg)}</p>
              </Reveal>
            );
          })}
        </div>

        {p.workedShow && (
          <Reveal index={1} className="hub-worked">
            <div className="hub-worked-story">
              {p.workedBadge && <span className="hub-worked-badge">{fillPartnerText(p.workedBadge, cfg)}</span>}
              <h3>{fillPartnerText(p.workedTitle, cfg)}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {fillPartnerText(p.workedIntro, cfg)}
              </p>
              <ol className="hub-worked-steps">
                <li>
                  <b>{p.workedStep1Number}</b>
                  <div>
                    <strong>{fillPartnerText(p.workedStep1Title, cfg)}</strong>
                    <span>{fillPartnerText(p.workedStep1Body, cfg)}</span>
                  </div>
                </li>
                <li>
                  <b>{p.workedStep2Number}</b>
                  <div>
                    <strong>{fillPartnerText(p.workedStep2Title, cfg)}</strong>
                    <span>{fillPartnerText(p.workedStep2Body, cfg)}</span>
                  </div>
                </li>
              </ol>
            </div>

            <div className="hub-worked-math">
              <p className="text-xs font-bold tracking-[0.12em] text-[#ffd37b] uppercase">
                {fillPartnerText(p.workedMathHeading, cfg)}
              </p>
              <div className="hub-worked-lines">
                <div className="hub-worked-row">
                  <div>
                    <strong>{fillPartnerText(p.workedLine1Title, cfg)}</strong>
                    <span>{fillPartnerText(p.workedLine1Body, cfg)}</span>
                  </div>
                  <strong className="hub-worked-num tabular-nums">
                    {activationTotal != null ? naira(activationTotal) : `${p.workedStep1Number}× reward`}
                  </strong>
                </div>
                <div className="hub-worked-row">
                  <div>
                    <strong>{fillPartnerText(p.workedLine2Title, cfg)}</strong>
                    <span>{fillPartnerText(p.workedLine2Body, cfg)}</span>
                  </div>
                  <strong className="hub-worked-num text-[#74efbe] tabular-nums">
                    {premiumTotal != null ? `+${naira(premiumTotal)}` : `+${p.workedStep2Number}× bonus`}
                  </strong>
                </div>
              </div>

              <div className="hub-worked-total">
                <div>
                  <span>{fillPartnerText(p.workedTotalLabel, cfg)}</span>
                  {activationTotal != null && (
                    <small className="block text-xs text-blue-100/80">
                      {premiumTotal != null
                        ? `${n1} × ${naira(rate!)} + ${n2} × ${naira(perUpgrade)}`
                        : `${n1} × ${naira(rate!)} activation reward + ${n2} Premium commissions`}
                    </small>
                  )}
                </div>
                <strong className="tabular-nums">
                  {activationTotal != null
                    ? premiumTotal != null
                      ? naira(activationTotal + premiumTotal)
                      : `${naira(activationTotal)} + bonus`
                    : "Both streams paid"}
                </strong>
              </div>

              <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-blue-100/85">
                <Bank size={17} className="mt-0.5 shrink-0 text-[#ffd37b]" />
                {fillPartnerText(p.workedFooterNote, cfg)}
              </p>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}

const AUDIENCE_ICONS = [ChalkboardTeacher, Desktop, UsersThree] as const;

export function WhoCanJoin({ cfg }: Config) {
  const [selected, setSelected] = useState<number | null>(null);
  const w = cfg.cms.whoCanJoin;
  return (
    <section id="who-can-join" className="hub-wrap st-sec">
      <Reveal className="hub-intro">
        <div>
          {w.kicker && <p className="hub-kicker">{fillPartnerText(w.kicker, cfg)}</p>}
          <h2 className="hub-heading">
            {fillPartnerText(w.heading, cfg)}
            <br className="hidden sm:block" />{" "}
            {w.headingAccent && <em>{fillPartnerText(w.headingAccent, cfg)}</em>}
          </h2>
        </div>
        <p>{fillPartnerText(w.lead, cfg)}</p>
      </Reveal>
      <div className="hub-people">
        {w.cards.map(({ title, body, tip }, i) => {
          const Icon = AUDIENCE_ICONS[i]!;
          return (
            <Reveal key={`${i}-${title}`} index={i}>
              <button
                className="hub-person"
                aria-expanded={selected === i}
                onClick={() => setSelected(selected === i ? null : i)}
              >
                <span className="hub-person-img" style={{ backgroundPosition: `${i * 50}% top` }} />
                <span className="hub-person-icon">
                  <Icon size={24} weight="duotone" />
                </span>
                <span className="hub-person-body">
                  <strong>{fillPartnerText(title, cfg)}</strong>
                  <span>{fillPartnerText(selected === i ? tip : body, cfg)}</span>
                  <b>
                    {selected === i ? w.closeTipLabel : w.openTipLabel} <ArrowUpRight weight="bold" />
                  </b>
                </span>
              </button>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export function BonusPerks({ cfg }: Config) {
  const { premium_commission: bonus, student_discount: discount } = cfg;
  const b = cfg.cms.bonus;
  if (!cfg.enabled || !((bonus.enabled && bonus.value) || (discount.enabled && discount.pct))) return null;
  return (
    <section className="bg-gold-soft text-on-gold-soft">
      <Reveal className="hub-wrap flex flex-col items-start gap-5 py-8 sm:flex-row sm:items-center">
        <Gift className="shrink-0" size={36} weight="duotone" />
        {bonus.enabled && !!bonus.value && <p className="font-semibold">{fillPartnerText(b.premiumText, cfg)}</p>}
        {discount.enabled && !!discount.pct && <p className="font-semibold">{fillPartnerText(b.discountText, cfg)}</p>}
      </Reveal>
    </section>
  );
}

export function PartnerFaq({ cfg }: Config) {
  const [active, setActive] = useState<number | null>(0);
  const f = cfg.cms.faq;
  return (
    <section id="faq" className="hub-wrap st-sec hub-faq">
      <Reveal>
        {f.kicker && <p className="hub-kicker">{fillPartnerText(f.kicker, cfg)}</p>}
        <h2 className="hub-heading">
          {fillPartnerText(f.heading, cfg)}
          <br /> {f.headingAccent && <em>{fillPartnerText(f.headingAccent, cfg)}</em>}
        </h2>
        <p className="hub-lead">{fillPartnerText(f.lead, cfg)}</p>
        <a className="hub-btn hub-outline mt-4" href={`mailto:${f.contactEmail}`}>
          <EnvelopeSimple size={20} />
          {fillPartnerText(f.contactLabel, cfg)}
        </a>
      </Reveal>
      <div className="grid min-w-0 gap-3">
        {f.items.map((item, i) => (
          <Reveal key={`${i}-${item.q}`} className="hub-answer" index={i % 3}>
            <h3>
              <button
                aria-expanded={i === active}
                aria-controls={`answer-${i}`}
                onClick={() => setActive(active === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left font-bold"
              >
                {fillPartnerText(item.q, cfg)}
                <Plus
                  size={20}
                  weight="bold"
                  className={`shrink-0 text-[var(--hub-blue)] transition-transform ${i === active ? "rotate-45" : ""}`}
                />
              </button>
            </h3>
            <div
              id={`answer-${i}`}
              aria-hidden={i !== active}
              className={`grid transition-[grid-template-rows,opacity] duration-300 ${i === active ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
            >
              <div className="overflow-hidden">
                <p className="pb-6 text-[15px] leading-relaxed text-muted-foreground">{fillPartnerText(item.a, cfg)}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function FinalCta({ cfg, isSubdomain }: { cfg: PartnerPublicConfig; isSubdomain: boolean }) {
  const c = cfg.cms.finalCta;
  return (
    <Reveal className="hub-wrap hub-final mb-16 text-center text-white">
      <h2 className="hub-heading mx-auto max-w-3xl">{fillPartnerText(c.heading, cfg)}</h2>
      <p className="my-6 text-blue-100">{fillPartnerText(c.body, cfg)}</p>
      <Link className="hub-btn hub-large hub-gold" href={partnerPath("/signup", isSubdomain)}>
        {fillPartnerText(c.buttonLabel, cfg)} <ArrowRight weight="bold" size={20} />
      </Link>
    </Reveal>
  );
}

export function PartnerFooter({
  isSubdomain,
  enabled,
  cfg,
}: {
  isSubdomain: boolean;
  enabled: boolean;
  cfg: PartnerPublicConfig;
}) {
  const ft = cfg.cms.footer;
  const nav = cfg.cms.nav;
  return (
    <footer className="border-t bg-surface-alt">
      <div className="hub-wrap py-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <Brand isSubdomain={isSubdomain} />
          <div className="flex flex-wrap gap-5 text-sm font-bold [&_a:hover]:underline">
            <a href="https://cbt.solutiontee.com">{ft.cbtLabel}</a>
            <Link href={partnerPath("/login", isSubdomain)}>{nav.loginLabel}</Link>
            {enabled && <Link href={partnerPath("/signup", isSubdomain)}>{nav.signupLabel}</Link>}
            <a href="https://cbt.solutiontee.com/privacy">Privacy</a>
            <a href="https://cbt.solutiontee.com/terms">Terms</a>
          </div>
        </div>
        <p className="mt-8 border-t pt-6 text-xs leading-6 text-muted-foreground">
          {fillPartnerText(ft.disclaimer, cfg)}
          {ft.companyLine ? (
            <>
              <br />
              {fillPartnerText(ft.companyLine, cfg)}
            </>
          ) : null}
        </p>
      </div>
    </footer>
  );
}
