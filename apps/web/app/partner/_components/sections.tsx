"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bank,
  Buildings,
  CaretDown,
  ChalkboardTeacher,
  Desktop,
  Gift,
  GraduationCap,
  Percent,
  ShareNetwork,
  ShieldCheck,
  UserPlus,
  UsersThree,
} from "@phosphor-icons/react";
import { naira } from "@/lib/money";
import { partnerPath, QUALIFY_LABEL, type PartnerPublicConfig } from "@/lib/partner-shared";

const ease = [0.22, 1, 0.36, 1] as const;

export function TrustStrip({ cfg }: { cfg: PartnerPublicConfig }) {
  return (
    <section className="border-b border-[#DCE2EB] bg-white py-8 text-[#06132B]">
      <div className="st-wrap flex flex-col items-center justify-between gap-6 md:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-5">
          {cfg.examLogos ? (
            <>
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/exam-bodies/jamb.png" alt="JAMB" className="h-8 w-auto object-contain" />
                <span className="text-sm font-bold text-[#0B1F44]">JAMB UTME</span>
              </div>
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/exam-bodies/waec.png" alt="WAEC" className="h-8 w-auto object-contain" />
                <span className="text-sm font-bold text-[#0B1F44]">WAEC WASSCE</span>
              </div>
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/exam-bodies/neco.png" alt="NECO" className="h-8 w-auto object-contain" />
                <span className="text-sm font-bold text-[#0B1F44]">NECO SSCE</span>
              </div>
            </>
          ) : (
            <span className="text-sm font-bold text-[#0B1F44]">JAMB UTME · WAEC WASSCE · NECO SSCE</span>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-[#4F5B70] tabular-nums">
          <span>
            <strong className="font-bold text-[#0B1F44]">{cfg.stats.questions.toLocaleString("en-NG")}+</strong> past questions
          </span>
          <span>
            <strong className="font-bold text-[#0B1F44]">{cfg.stats.study_items.toLocaleString("en-NG")}+</strong> notes & videos
          </span>
          <span>
            <strong className="font-bold text-[#0B1F44]">Android & Windows</strong> apps
          </span>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks({ cfg }: { cfg: PartnerPublicConfig }) {
  const still = useReducedMotion();
  const qRule = QUALIFY_LABEL[cfg.qualify_on] ?? QUALIFY_LABEL.first_test;
  const steps = [
    {
      num: "01",
      icon: UserPlus,
      title: "Register in under 2 minutes",
      body: "Sign up with your email or Google account, select your school, tutorial class, or centre type, and get your unique referral code.",
    },
    {
      num: "02",
      icon: ShareNetwork,
      title: "Share your code with students",
      body: `Write it on the board, pin your printable code card, or share on WhatsApp. Students enter it right inside the SolutionTee CBT app when signing up.`,
    },
    {
      num: "03",
      icon: Bank,
      title: "Track earnings & withdraw to bank",
      body: `${qRule.short} — and your balance updates automatically. Once you reach ${naira(cfg.min_withdrawal_kobo)}, enter your bank details and withdraw.`,
    },
  ];

  return (
    <section id="how-it-works" className="bg-white py-20 text-[#06132B] sm:py-28">
      <div className="st-wrap">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-[#0B1F44] sm:text-4xl">
            How SolutionTee Partnering Hub works
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#4F5B70]">
            No complicated paperwork, no chasing reports. Everything from student tracking to Nigerian bank withdrawals happens in one clean dashboard.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {steps.map((s, idx) => {
            const IconCmp = s.icon;
            return (
              <motion.div
                key={s.num}
                initial={still ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.55, delay: idx * 0.1, ease }}
                className="relative flex flex-col justify-between rounded-3xl border border-[#DCE2EB] bg-[#FAFBFD] p-7"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="grid size-12 place-items-center rounded-2xl bg-[#0B1F44] text-[#F2B233]">
                      <IconCmp size={24} weight="fill" />
                    </div>
                    <span className="font-mono text-2xl font-bold text-[#C3CBD8] tabular-nums">{s.num}</span>
                  </div>
                  <h3 className="mt-6 text-xl font-bold text-[#0B1F44]">{s.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4F5B70]">{s.body}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function WhoCanJoin() {
  const still = useReducedMotion();
  return (
    <section id="who-can-join" className="bg-[#EEF2F9]/60 py-20 text-[#06132B] sm:py-28">
      <div className="st-wrap">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-[#0B1F44] sm:text-4xl">
            Built for everyone who reaches exam candidates
          </h2>
          <p className="mt-3 text-base text-[#4F5B70]">
            Whether you run a 500-student school or teach a focused weekend JAMB class, your referral code turns your recommendation into income.
          </p>
        </div>

        {/* Asymmetric editorial grid */}
        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          <motion.div
            initial={still ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.55, ease }}
            className="flex flex-col justify-between rounded-3xl bg-[#0B1F44] p-7 text-white lg:col-span-7 sm:p-9"
          >
            <div>
              <div className="grid size-12 place-items-center rounded-2xl bg-[#F2B233] text-[#0B1F44]">
                <Buildings size={24} weight="fill" />
              </div>
              <h3 className="mt-6 text-2xl font-bold">Secondary Schools & Tutorial Classes</h3>
              <p className="mt-3 max-w-lg text-base leading-relaxed text-[#C9D5EA]">
                Give SS2 and SS3 candidates real timed JAMB, WAEC, and NECO CBT practice with AI explanations and study notes — while earning revenue for your school or tutorial centre.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap gap-2 text-xs font-semibold text-[#F9D99A]">
              <span className="rounded-full border border-white/15 bg-white/6 px-3 py-1.5">Printable noticeboard poster</span>
              <span className="rounded-full border border-white/15 bg-white/6 px-3 py-1.5">Shared lab support (Trusted Centre)</span>
            </div>
          </motion.div>

          <motion.div
            initial={still ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.55, delay: 0.08, ease }}
            className="flex flex-col justify-between rounded-3xl border border-[#DCE2EB] bg-white p-7 lg:col-span-5 sm:p-9"
          >
            <div>
              <div className="grid size-12 place-items-center rounded-2xl bg-[#E7EEF7] text-[#2563B3]">
                <Desktop size={24} weight="fill" />
              </div>
              <h3 className="mt-6 text-2xl font-bold text-[#0B1F44]">JAMB & CBT Centres / Cybercafés</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#4F5B70]">
                Every candidate who comes in for JAMB registration or mock tests needs daily practice on their phone. Hand them your centre&apos;s code at the desk and earn on every sign-up.
              </p>
            </div>
            <p className="mt-6 text-xs font-bold text-[#2563B3]">Works on both Android phones & Windows laptops</p>
          </motion.div>

          <motion.div
            initial={still ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.55, delay: 0.14, ease }}
            className="rounded-3xl border border-[#DCE2EB] bg-white p-7 lg:col-span-4"
          >
            <div className="grid size-11 place-items-center rounded-2xl bg-[#FDF3E0] text-[#8C600F]">
              <ChalkboardTeacher size={22} weight="fill" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#0B1F44]">Teachers & Private Tutors</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4F5B70]">
              Recommend SolutionTee CBT to your private lesson students and WhatsApp study groups. Track every student live.
            </p>
          </motion.div>

          <motion.div
            initial={still ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.55, delay: 0.2, ease }}
            className="rounded-3xl border border-[#DCE2EB] bg-white p-7 lg:col-span-4"
          >
            <div className="grid size-11 place-items-center rounded-2xl bg-[#ECFAF2] text-[#14874F]">
              <GraduationCap size={22} weight="fill" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#0B1F44]">Student Ambassadors</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4F5B70]">
              Class reps, study group admins, and university freshers helping younger candidates pass JAMB and WAEC.
            </p>
          </motion.div>

          <motion.div
            initial={still ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.55, delay: 0.26, ease }}
            className="rounded-3xl border border-[#DCE2EB] bg-white p-7 lg:col-span-4"
          >
            <div className="grid size-11 place-items-center rounded-2xl bg-[#EEF2F9] text-[#0B1F44]">
              <UsersThree size={22} weight="fill" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#0B1F44]">Education Creators & Promoters</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4F5B70]">
              Run an education page on Facebook, WhatsApp, YouTube, or TikTok? Share your code and turn views into payouts.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function BonusPerks({ cfg }: { cfg: PartnerPublicConfig }) {
  const premOn = cfg.premium_commission.enabled && Boolean(cfg.premium_commission.value);
  const discOn = cfg.student_discount.enabled && Boolean(cfg.student_discount.pct);
  if (!premOn && !discOn) return null;

  return (
    <section className="bg-white py-16 text-[#06132B] sm:py-20">
      <div className="st-wrap">
        <div className="rounded-3xl border border-[#F6C970]/60 bg-[#FDF3E0]/55 p-7 sm:p-10">
          <h2 className="text-2xl font-bold tracking-tight text-[#0B1F44] sm:text-3xl">
            Extra rewards active right now
          </h2>
          <div className={`mt-6 grid gap-5 ${premOn && discOn ? "md:grid-cols-2" : "max-w-2xl"}`}>
            {premOn ? (
              <div className="rounded-2xl border border-[#DCE2EB] bg-white p-6">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-xl bg-[#0B1F44] text-[#F2B233]">
                    <Gift size={20} weight="fill" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1F44]">Premium Upgrade Bonus</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#4F5B70]">
                  Whenever a student you invited upgrades to SolutionTee Premium, you earn an extra{" "}
                  <strong className="text-[#0B1F44]">
                    {cfg.premium_commission.mode === "fixed"
                      ? naira(cfg.premium_commission.value ?? 0)
                      : `${cfg.premium_commission.value}% commission`}
                  </strong>{" "}
                  {cfg.premium_commission.scope === "every_payment" ? "on every Premium payment they make." : "on their first Premium upgrade."}
                </p>
              </div>
            ) : null}

            {discOn ? (
              <div className="rounded-2xl border border-[#DCE2EB] bg-white p-6">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-xl bg-[#2563B3] text-white">
                    <Percent size={20} weight="bold" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1F44]">{cfg.student_discount.pct}% Student Discount</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#4F5B70]">
                  Students who register with your partner code automatically enjoy{" "}
                  <strong className="text-[#0B1F44]">{cfg.student_discount.pct}% off</strong> when upgrading to Premium on Paystack — making your code even easier to recommend.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export function PartnerFaq({ cfg }: { cfg: PartnerPublicConfig }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const qRule = QUALIFY_LABEL[cfg.qualify_on] ?? QUALIFY_LABEL.first_test;

  const faqs = [
    {
      q: "Is joining SolutionTee Partnering Hub completely free?",
      a: "Yes. You never pay anything to join. Sign up with your email or Google account, get your unique referral code, and start sharing with students right away.",
    },
    {
      q: "When does a referred student count toward my earnings?",
      a: `${qRule.detail} You can watch both pending and qualified students in real time on your dashboard.`,
    },
    {
      q: "What if my school or JAMB CBT centre registers students on shared lab devices?",
      a: "Normal accounts require each student to use their own phone to prevent fake accounts. If you are a verified school or JAMB CBT centre using shared lab devices, message support after signing up and our team will turn on Trusted Centre mode on your account.",
    },
    {
      q: "How and when can I withdraw my money?",
      a: `Once your available balance reaches ${naira(cfg.min_withdrawal_kobo)}, you can enter your Nigerian bank account details directly on your dashboard (verified instantly via Paystack) and withdraw up to ${naira(cfg.max_daily_withdrawal_kobo)} per day.`,
    },
    {
      q: "Do students need a special version of the app to use my referral code?",
      a: "No! Your referral code works immediately on the SolutionTee CBT Android app (Google Play and website download) and the Windows app.",
    },
  ];

  return (
    <section id="faq" className="bg-white py-20 text-[#06132B] sm:py-28">
      <div className="st-wrap max-w-3xl">
        <h2 className="text-3xl font-bold tracking-tight text-[#0B1F44] sm:text-4xl">Frequently asked questions</h2>
        <div className="mt-8 divide-y divide-[#DCE2EB] border-y border-[#DCE2EB]">
          {faqs.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="text-base font-bold text-[#0B1F44]">{item.q}</span>
                  <CaretDown
                    size={18}
                    weight="bold"
                    className={`shrink-0 text-[#4F5B70] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 text-sm leading-relaxed text-[#4F5B70]">{item.a}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ isSubdomain }: { isSubdomain: boolean }) {
  return (
    <section className="bg-[#06132B] py-20 text-white sm:py-24">
      <div className="st-wrap text-center">
        <div className="mx-auto max-w-2xl">
          <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-[#F2B233]/15 text-[#F2B233]">
            <ShieldCheck size={30} weight="fill" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to start earning with SolutionTee CBT?
          </h2>
          <p className="mt-4 text-base text-[#C9D5EA]">
            Create your free partner account now, grab your referral code, and help your students ace JAMB, WAEC, and NECO.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={partnerPath("/signup", isSubdomain)}
              className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#F2B233] px-7 text-base font-bold text-[#0B1F44] transition-transform hover:-translate-y-0.5 sm:w-auto"
            >
              Become a Partner
              <ArrowRight size={18} weight="bold" />
            </Link>
            <Link
              href={partnerPath("/login", isSubdomain)}
              className="inline-flex h-13 w-full items-center justify-center rounded-2xl border border-white/20 px-7 text-base font-semibold text-white hover:bg-white/10 sm:w-auto"
            >
              Log in to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PartnerFooter({ isSubdomain }: { isSubdomain: boolean }) {
  return (
    <footer className="border-t border-white/10 bg-[#040D1E] py-12 text-[#8FA2C4]">
      <div className="st-wrap">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="flex items-center gap-3 text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/favicon.svg" alt="" className="size-9 rounded-xl" />
            <div>
              <p className="text-sm font-bold">SolutionTee Partnering Hub</p>
              <p className="text-xs text-[#8FA2C4]">Learn. Think. Solve.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <a href="https://cbt.solutiontee.com" className="hover:text-white">SolutionTee CBT App</a>
            <Link href={partnerPath("/login", isSubdomain)} className="hover:text-white">Partner Log in</Link>
            <Link href={partnerPath("/signup", isSubdomain)} className="hover:text-white">Become a Partner</Link>
            <a href="https://cbt.solutiontee.com/privacy" className="hover:text-white">Privacy</a>
            <a href="https://cbt.solutiontee.com/terms" className="hover:text-white">Terms</a>
          </div>
        </div>
        <p className="mt-8 border-t border-white/10 pt-6 text-xs leading-relaxed text-[#6F84A9]">
          SolutionTee CBT is an independent exam-practice platform and is not affiliated with or endorsed by JAMB, WAEC or NECO.
          {" "}· SOLUTIONTEE EDUTECH AND ICT SERVICES (RC 9123561), Lagos, Nigeria.
        </p>
      </div>
    </footer>
  );
}
