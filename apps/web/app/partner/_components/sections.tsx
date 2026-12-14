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
  Desktop,
  Gift,
  Plus,
  ShareNetwork,
  UserPlus,
  UsersThree,
} from "@phosphor-icons/react";
import { naira } from "@/lib/money";
import { partnerPath, QUALIFY_LABEL, type PartnerPublicConfig } from "@/lib/partner-shared";
import { Brand } from "./brand";

type Config = { cfg: PartnerPublicConfig };

export function TrustStrip({ cfg }: Config) {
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
          {[
            [cfg.stats.questions, "Past questions"],
            [cfg.stats.subjects, "Subjects"],
            [cfg.stats.study_items, "Notes & videos"],
          ].map(([n, label]) => (
            <div key={label}>
              <strong className="block text-xl tracking-tight sm:text-2xl">
                <Count value={Number(n)} />
                {label !== "Subjects" && "+"}
              </strong>
              <span className="text-xs text-muted-foreground sm:text-sm">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorks({ cfg }: Config) {
  const stages = [
    {
      title: "Get your own code",
      body: cfg.require_approval
        ? "Register for free with email or Google. We’ll reserve your code while your account is reviewed."
        : "Register for free with email or Google. Your unique referral code will be waiting on your dashboard.",
      icon: UserPlus,
    },
    {
      title: "Invite your students",
      body: "Share on WhatsApp or print a classroom flyer. Students enter your code when they sign up for SolutionTee CBT.",
      icon: ShareNetwork,
    },
    {
      title: "Get paid to your bank",
      body: `${QUALIFY_LABEL[cfg.qualify_on].detail} Withdraw to a Nigerian bank account from ${naira(cfg.min_withdrawal_kobo)}.`,
      icon: Bank,
    },
  ];
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 90%", "center 48%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 85, damping: 22 });
  const left = useTransform(progress, [0, 1], ["5%", "95%"]);
  return (
    <section id="how-it-works" className="hub-wrap st-sec">
      <Reveal className="text-center">
        <p className="hub-kicker">How it works</p>
        <h2 className="hub-heading">
          One code. <em>Three simple steps.</em>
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
          <Reveal key={title} index={i} className="hub-step">
            <div className="hub-model" aria-hidden>
              {i === 0 ? (
                <div className="hub-pass">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Image src="/brand/favicon.svg" width={24} height={24} alt="" /> SolutionTee
                  </div>
                  <p className="mt-3 mb-1 text-[.85em] text-slate-500">Sample partner code</p>
                  <strong className="block font-mono text-[1.65em] tracking-wide text-[#195bc7]">STAR-7K4M</strong>
                  <span>
                    <CheckCircle weight="fill" />
                  </span>
                </div>
              ) : i === 1 ? (
                <div className="hub-chat">
                  <div>How can I practise for JAMB?</div>
                  <div>
                    Try SolutionTee CBT!
                    <br />
                    Use my code <b>STAR-7K4M</b> <Checks weight="bold" />
                  </div>
                </div>
              ) : (
                <div className="hub-bank">
                  <div>
                    <Bank size="1.8em" weight="duotone" />
                    <strong>Bank transfer</strong>
                  </div>
                  <div>
                    <CheckCircle size="1.5em" weight="fill" /> Payment received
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

const audiences = [
  {
    title: "Teachers & schools",
    icon: ChalkboardTeacher,
    body: "Give your class a way to practise between lessons.",
    tip: "Print your code on your next revision sheet. Ask students to take a timed mock and bring one tricky question to class.",
  },
  {
    title: "CBT & tutorial centres",
    icon: Desktop,
    body: "Keep helping candidates long after registration day.",
    tip: "Put your flyer at the registration desk. If your school or centre uses shared computers, ask us about Trusted Centre mode.",
  },
  {
    title: "Creators & student leaders",
    icon: UsersThree,
    body: "Turn your study group into a practice community.",
    tip: "Post a weekly past question. Add your code to the answer so classmates and followers can practise more questions on their own.",
  },
];
export function WhoCanJoin() {
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <section id="who-can-join" className="hub-wrap st-sec">
      <Reveal className="hub-intro">
        <div>
          <p className="hub-kicker">Who can join</p>
          <h2 className="hub-heading">
            Who already turns to you
            <br className="hidden sm:block" /> <em>for study advice?</em>
          </h2>
        </div>
        <p>
          From one private lesson to a school of hundreds, you can start with the students you already know. Choose a
          group for a sharing idea.
        </p>
      </Reveal>
      <div className="hub-people">
        {audiences.map(({ title, body, tip, icon: Icon }, i) => (
          <Reveal key={title} index={i}>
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
                <strong>{title}</strong>
                <span>{selected === i ? tip : body}</span>
                <b>
                  {selected === i ? "Close tip" : "See sharing tip"} <ArrowUpRight weight="bold" />
                </b>
              </span>
            </button>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function BonusPerks({ cfg }: Config) {
  const { premium_commission: bonus, student_discount: discount } = cfg;
  if (!cfg.enabled || !((bonus.enabled && bonus.value) || (discount.enabled && discount.pct))) return null;
  return (
    <section className="bg-gold-soft text-on-gold-soft">
      <Reveal className="hub-wrap flex flex-col items-start gap-5 py-8 sm:flex-row sm:items-center">
        <Gift className="shrink-0" size={36} weight="duotone" />
        {bonus.enabled && !!bonus.value && (
          <p>
            Earn <b>{bonus.mode === "fixed" ? naira(bonus.value) : `${bonus.value}%`} extra</b> on{" "}
            {bonus.scope === "every_payment" ? "each Premium payment" : "the first Premium purchase"} by a referred
            student.
          </p>
        )}
        {discount.enabled && !!discount.pct && (
          <p>
            Your students get <b>{discount.pct}% off</b> {discount.scope === "every_payment" ? "every" : "their first"}{" "}
            Premium payment through Paystack.
          </p>
        )}
      </Reveal>
    </section>
  );
}

export function PartnerFaq({ cfg }: Config) {
  const [active, setActive] = useState<number | null>(0);
  const items = [
    [
      "Do my students need to buy Premium?",
      "No. Your referral reward depends on the qualification step below. Students can start practising for free.",
    ],
    [
      "How do I know who has qualified?",
      "Open Students in your dashboard. Each referral shows a status, the date they joined and what you earned. Pending students still have a step to complete.",
    ],
    [
      "Does it cost anything to join?",
      "No. Creating a partner account, getting a code and sharing it with students are all free.",
    ],
    [
      "When does a student qualify?",
      QUALIFY_LABEL[cfg.qualify_on].detail + " You can check each referral’s status on your dashboard.",
    ],
    [
      "Can students use shared school computers?",
      "If your school or CBT centre uses shared devices, contact support@mail.solutiontee.com to ask about Trusted Centre mode. Otherwise, each student should use their own phone.",
    ],
    [
      "How do I withdraw my earnings?",
      `Once you have ${naira(cfg.min_withdrawal_kobo)}, select Withdraw on your dashboard. Verify your Nigerian bank account and choose an amount up to your daily limit of ${naira(cfg.max_daily_withdrawal_kobo)}.`,
    ],
    [
      "Where can students use my code?",
      "Students can enter your code during sign-up on the SolutionTee CBT app for Android or Windows.",
    ],
  ];
  return (
    <section id="faq" className="hub-wrap st-sec hub-faq">
      <Reveal>
        <p className="hub-kicker">FAQ</p>
        <h2 className="hub-heading">
          Questions before
          <br /> <em>you join?</em>
        </h2>
        <p className="hub-lead">Can’t find your answer here?</p>
        <a className="hub-btn hub-outline mt-4" href="mailto:support@mail.solutiontee.com">
          <EnvelopeSimple size={20} />
          Ask our team
        </a>
      </Reveal>
      <div className="grid min-w-0 gap-3">
        {items.map(([q, a], i) => (
          <Reveal key={q} className="hub-answer" index={i % 3}>
            <h3>
              <button
                aria-expanded={i === active}
                aria-controls={`answer-${i}`}
                onClick={() => setActive(active === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left font-bold"
              >
                {q}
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
                <p className="pb-6 text-[15px] leading-relaxed text-muted-foreground">{a}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function FinalCta({ isSubdomain }: { isSubdomain: boolean }) {
  return (
    <Reveal className="hub-wrap hub-final mb-16 text-center text-white">
      <h2 className="hub-heading mx-auto max-w-3xl">Think of one student taking an exam this year.</h2>
      <p className="my-6 text-blue-100">Start with them. Get your free code and send your first invitation today.</p>
      <Link className="hub-btn hub-large hub-gold" href={partnerPath("/signup", isSubdomain)}>
        Become a partner <ArrowRight weight="bold" size={20} />
      </Link>
    </Reveal>
  );
}

export function PartnerFooter({ isSubdomain, enabled }: { isSubdomain: boolean; enabled: boolean }) {
  return (
    <footer className="border-t bg-surface-alt">
      <div className="hub-wrap py-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <Brand isSubdomain={isSubdomain} />
          <div className="flex flex-wrap gap-5 text-sm font-bold [&_a:hover]:underline">
            <a href="https://cbt.solutiontee.com">SolutionTee CBT</a>
            <Link href={partnerPath("/login", isSubdomain)}>Log in</Link>
            {enabled && <Link href={partnerPath("/signup", isSubdomain)}>Become a partner</Link>}
            <a href="https://cbt.solutiontee.com/privacy">Privacy</a>
            <a href="https://cbt.solutiontee.com/terms">Terms</a>
          </div>
        </div>
        <p className="mt-8 border-t pt-6 text-xs leading-6 text-muted-foreground">
          SolutionTee CBT is an independent exam-practice platform and is not affiliated with or endorsed by JAMB, WAEC
          or NECO.
          <br />
          SOLUTIONTEE EDUTECH AND ICT SERVICES (RC 9123561), Lagos, Nigeria.
        </p>
      </div>
    </footer>
  );
}
