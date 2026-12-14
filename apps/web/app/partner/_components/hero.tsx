"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bank,
  CheckCircle,
  Copy,
  GraduationCap,
  SealCheck,
  TrendUp,
  UsersThree,
} from "@phosphor-icons/react";
import { naira } from "@/lib/money";
import { partnerPath, type PartnerPublicConfig } from "@/lib/partner-shared";

const ease = [0.22, 1, 0.36, 1] as const;

const LIVE_FEED = [
  { name: "Chinedu O.", school: "JAMB Practice", status: "Qualified" },
  { name: "Amina B.", school: "WAEC Prep", status: "Qualified" },
  { name: "Tunde A.", school: "JAMB Mock", status: "Qualified" },
  { name: "Blessing E.", school: "NECO Practice", status: "Qualified" },
];

export function PartnerHero({ cfg, isSubdomain }: { cfg: PartnerPublicConfig; isSubdomain: boolean }) {
  const still = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % LIVE_FEED.length), 2800);
    return () => window.clearInterval(id);
  }, [still]);

  const perStudent = cfg.show_rates_public && cfg.per_student_kobo ? cfg.per_student_kobo : 10000;
  const previewStudents = 42 + tick;
  const previewBalance = previewStudents * perStudent;
  const latest = LIVE_FEED[tick] ?? LIVE_FEED[0]!;

  const signupHref = partnerPath("/signup", isSubdomain);
  const loginHref = partnerPath("/login", isSubdomain);

  return (
    <section className="relative overflow-hidden bg-[#06132B] pb-18 pt-26 text-white sm:pb-24 sm:pt-32 lg:min-h-[94svh] lg:pb-20 lg:pt-28">
      {/* Subtle architectural coordinate grid + soft radial glows (zero heavy runtime blur filters) */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_78%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-56 -top-24 size-[780px] bg-[radial-gradient(closest-side,rgba(37,99,179,.36),transparent)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-48 -right-40 size-[700px] bg-[radial-gradient(closest-side,rgba(242,178,51,.18),transparent)]"
        aria-hidden
      />

      <div className="st-wrap relative grid items-center gap-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)] lg:gap-12">
        {/* Left copy column */}
        <div>
          <h1 className="st-h1 font-bold tracking-[-0.03em] text-white">
            <motion.span
              className="block"
              initial={still ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease }}
            >
              Bring students to
            </motion.span>
            <motion.span
              className="block"
              initial={still ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease }}
            >
              SolutionTee CBT.
            </motion.span>
            <motion.span
              className="mt-1 block text-[#F2B233]"
              initial={still ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease }}
            >
              Earn per student.
            </motion.span>
          </h1>

          <motion.p
            initial={still ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease }}
            className="st-lead mt-6 max-w-xl text-[#C9D5EA]"
          >
            Built for Nigerian secondary schools, tutorial classes, JAMB centres, teachers, and student leaders.
            Share your unique referral code, watch every student sign-up live on your dashboard, and withdraw straight to your Nigerian bank account.
          </motion.p>

          <motion.div
            initial={still ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.34, ease }}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Link
              href={signupHref}
              className="group relative inline-flex h-13 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[#F2B233] px-6 text-base font-bold text-[#0B1F44] shadow-[0_14px_30px_-12px_rgba(242,178,51,.65)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <span
                className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                aria-hidden
              />
              Create Free Partner Account
              <ArrowRight size={18} weight="bold" />
            </Link>
            <Link
              href={loginHref}
              className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/8 px-6 text-base font-semibold text-white transition-colors hover:bg-white/14"
            >
              Partner Log in
            </Link>
          </motion.div>

          {/* Compact live highlights strip */}
          <motion.div
            initial={still ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.48 }}
            className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-[#B4C3DD]"
          >
            {cfg.show_rates_public && cfg.per_student_kobo ? (
              <span className="inline-flex items-center gap-2">
                <CheckCircle size={17} weight="fill" className="text-[#F2B233]" />
                <strong className="font-bold text-white tabular-nums">{naira(cfg.per_student_kobo)}</strong> per qualified student
              </span>
            ) : null}
            <span className="inline-flex items-center gap-2">
              <CheckCircle size={17} weight="fill" className="text-[#7FD8A6]" />
              Withdraw from <strong className="font-bold text-white tabular-nums">{naira(cfg.min_withdrawal_kobo)}</strong>
            </span>
            {cfg.premium_commission.enabled && cfg.premium_commission.value ? (
              <span className="inline-flex items-center gap-2">
                <CheckCircle size={17} weight="fill" className="text-[#7AA0D1]" />
                Bonus{" "}
                <strong className="font-bold text-white tabular-nums">
                  {cfg.premium_commission.mode === "fixed"
                    ? naira(cfg.premium_commission.value)
                    : `${cfg.premium_commission.value}%`}
                </strong>{" "}
                on Premium upgrades
              </span>
            ) : null}
            {cfg.student_discount.enabled && cfg.student_discount.pct ? (
              <span className="inline-flex items-center gap-2">
                <CheckCircle size={17} weight="fill" className="text-[#F2B233]" />
                Students get <strong className="font-bold text-white tabular-nums">{cfg.student_discount.pct}% off</strong> Premium
              </span>
            ) : null}
          </motion.div>
        </div>

        {/* Right visual showcase: Live interactive-style Partner Dashboard Card */}
        <motion.div
          initial={still ? false : { opacity: 0, y: 28, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.18, ease }}
          className="relative mx-auto w-full max-w-[500px]"
        >
          <div className="rounded-[24px] border border-white/12 bg-[#0D1E3F]/95 p-5 shadow-[0_28px_60px_-20px_rgba(0,0,0,.65)] sm:p-6">
            {/* Card header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-[#2563B3]/25 text-[#98B6DB]">
                  <GraduationCap size={22} weight="fill" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Bright Stars Tutorial</p>
                  <p className="text-xs text-[#98B6DB]">Tutorial Class · Active Partner</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#14874F]/25 px-2.5 py-1 text-xs font-bold text-[#7FD8A6]">
                <SealCheck size={14} weight="fill" /> Verified
              </span>
            </div>

            {/* Balance & student stats */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#071530] p-4 ring-1 ring-white/8">
                <span className="text-xs font-medium text-[#98B6DB]">Available Balance</span>
                <motion.p
                  key={cfg.show_rates_public ? previewBalance : "hidden"}
                  initial={still ? false : { opacity: 0.5, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-1.5 text-2xl font-bold tracking-tight text-white tabular-nums sm:text-[26px]"
                >
                  {cfg.show_rates_public && cfg.per_student_kobo ? naira(previewBalance) : "Live Wallet"}
                </motion.p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#7FD8A6]">
                  <TrendUp size={13} weight="bold" /> Ready to withdraw
                </span>
              </div>
              <div className="rounded-2xl bg-[#071530] p-4 ring-1 ring-white/8">
                <span className="text-xs font-medium text-[#98B6DB]">Qualified Students</span>
                <motion.p
                  key={previewStudents}
                  initial={still ? false : { opacity: 0.5, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-1.5 text-2xl font-bold tracking-tight text-[#F2B233] tabular-nums sm:text-[26px]"
                >
                  {previewStudents}
                </motion.p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#98B6DB]">
                  <UsersThree size={13} weight="bold" /> +6 pending setup
                </span>
              </div>
            </div>

            {/* Referral code display */}
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#F2B233]/35 bg-[#F2B233]/10 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold text-[#F9D99A]">Your Partner Referral Code</p>
                <p className="mt-0.5 font-mono text-lg font-bold tracking-wider text-white">BRIGHT-7K4M</p>
              </div>
              <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F2B233] px-3 text-xs font-bold text-[#0B1F44]">
                <Copy size={14} weight="bold" /> Copy code
              </span>
            </div>

            {/* Animated incoming student activity row */}
            <div className="mt-4 rounded-2xl bg-[#071530]/90 p-3.5 ring-1 ring-white/8">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#8FA2C4]">
                <span>Latest student activity</span>
                <span className="inline-flex items-center gap-1 text-[#7FD8A6]">
                  <span className="size-1.5 rounded-full bg-[#1FA463]" /> Live
                </span>
              </div>
              <motion.div
                key={latest.name}
                initial={still ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease }}
                className="mt-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="grid size-8 place-items-center rounded-full bg-[#2563B3] text-xs font-bold text-white">
                    {latest.name.slice(0, 1)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{latest.name}</p>
                    <p className="text-xs text-[#98B6DB]">{latest.school} · {latest.status}</p>
                  </div>
                </div>
                <span className="rounded-lg bg-[#14874F]/25 px-2.5 py-1 text-xs font-bold text-[#7FD8A6] tabular-nums">
                  {cfg.show_rates_public && cfg.per_student_kobo ? `+${naira(perStudent)}` : "Credited"}
                </span>
              </motion.div>
            </div>

            {/* Payout strip */}
            <div className="mt-4 flex items-center justify-between gap-2 text-xs text-[#98B6DB]">
              <span className="inline-flex items-center gap-1.5">
                <Bank size={15} weight="fill" className="text-[#F2B233]" />
                Direct transfer to any Nigerian bank
              </span>
              <span className="font-semibold text-white">Sample preview</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
