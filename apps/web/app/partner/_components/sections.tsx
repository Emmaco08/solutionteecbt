"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { useInView } from "motion/react";
import {
  ArrowRight,
  Bank,
  Buildings,
  ChalkboardTeacher,
  Desktop,
  Gift,
  GraduationCap,
  Plus,
  ShareNetwork,
  UserPlus,
  UsersThree,
  VideoCamera,
} from "@phosphor-icons/react";
import { naira } from "@/lib/money";
import { partnerPath, QUALIFY_LABEL, type PartnerPublicConfig } from "@/lib/partner-shared";
import { Brand } from "./brand";

type Config = { cfg: PartnerPublicConfig };
function Reveal({ children, index = 0, className }: { children: React.ReactNode; index?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, margin: "0px 0px 36px 0px" });
  return (
    <div
      ref={ref}
      className={`${className ?? ""} ${visible ? "hub-enter" : ""}`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {children}
    </div>
  );
}

export function TrustStrip({ cfg }: Config) {
  return (
    <section className="border-y border-border bg-card">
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
                {n.toLocaleString("en-NG")}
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
  const steps = [
    {
      icon: UserPlus,
      title: "Get your referral code",
      body: `Sign up with email or Google and tell us about your work. ${cfg.require_approval ? "You can use your code once your account is approved." : "Your code will appear on your dashboard."}`,
    },
    {
      icon: ShareNetwork,
      title: "Share it with students",
      body: "Send your code on WhatsApp or print a flyer for your classroom. Students enter the code when they sign up for SolutionTee CBT.",
    },
    {
      icon: Bank,
      title: "Withdraw your earnings",
      body: `Track each student’s progress on your dashboard. Transfer your earnings to a Nigerian bank account from ${naira(cfg.min_withdrawal_kobo)}.`,
    },
  ];
  return (
    <section id="how-it-works" className="bg-surface-alt st-sec">
      <div className="hub-wrap">
        <Reveal className="text-center">
          <p className="hub-kicker">How it works</p>
          <h2 className="hub-heading">From referral to payout</h2>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} index={i} className="hub-panel p-6 lg:p-8">
              <div className="flex items-center justify-between">
                <span
                  className={`grid size-14 place-items-center rounded-2xl ${["bg-info-soft text-on-info-soft", "bg-gold-soft text-on-gold-soft", "bg-success-soft text-success"][i]}`}
                >
                  <Icon size={30} weight="duotone" />
                </span>
                <span className="text-4xl font-bold tracking-tighter text-subtle/45">0{i + 1}</span>
              </div>
              <h3 className="mt-7 mb-3 text-xl font-bold tracking-tight">{title}</h3>
              <p className="text-[15px] leading-relaxed text-muted-foreground">{body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhoCanJoin() {
  const groups = [
    {
      icon: Buildings,
      title: "Schools & tutorial centres",
      body: "Put a flyer on your noticeboard or give your code to each new class.",
    },
    {
      icon: Desktop,
      title: "CBT centres & cybercafés",
      body: "Share your code with candidates when they register for exams.",
    },
    {
      icon: ChalkboardTeacher,
      title: "Teachers & tutors",
      body: "Give your students practice questions to work through between lessons.",
    },
    {
      icon: GraduationCap,
      title: "Student ambassadors",
      body: "Introduce classmates and study groups to timed exam practice.",
    },
    {
      icon: VideoCamera,
      title: "Education creators",
      body: "Include your code in a study video, group chat or newsletter.",
    },
    {
      icon: UsersThree,
      title: "Community leaders",
      body: "Reach students through a local group, club or mentoring programme.",
    },
  ];
  return (
    <section id="who-can-join" className="bg-surface-alt st-sec">
      <div className="hub-wrap">
        <Reveal>
          <p className="hub-kicker">Who can join</p>
          <h2 className="hub-heading">Do you work with students?</h2>
        </Reveal>
        <div className="mt-10 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} index={i % 3} className="flex gap-4 border-t pt-6">
              <Icon size={30} weight="duotone" className="shrink-0 text-[var(--hub-blue)]" />
              <div>
                <h3 className="mb-2 text-lg font-bold tracking-tight">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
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
    <section id="faq" className="hub-wrap st-sec grid items-start gap-8 md:grid-cols-[.8fr_1.2fr]">
      <Reveal>
        <p className="hub-kicker">FAQ</p>
        <h2 className="hub-heading max-w-sm">Frequently asked questions</h2>
      </Reveal>
      <div className="divide-y border-y">
        {items.map(([q, a], i) => (
          <div key={q}>
            <h3>
              <button
                aria-expanded={i === active}
                aria-controls={`answer-${i}`}
                onClick={() => setActive(active === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 py-6 text-left font-bold"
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
          </div>
        ))}
      </div>
    </section>
  );
}

export function FinalCta({ isSubdomain }: { isSubdomain: boolean }) {
  return (
    <Reveal className="hub-wrap hub-banner mb-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl p-8 text-white sm:p-14">
      <h2 className="hub-heading max-w-xl">Ready to share your first referral code?</h2>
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
