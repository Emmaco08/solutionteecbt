"use client";
import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Bank, Coins, Sparkle } from "@phosphor-icons/react";
import { naira } from "@/lib/money";
import { partnerPath, type PartnerPublicConfig } from "@/lib/partner-shared";

const ease = [0.22, 1, 0.36, 1] as const;

export function EarningsCalculator({ cfg, isSubdomain }: { cfg: PartnerPublicConfig; isSubdomain: boolean }) {
  const still = useReducedMotion();
  const [students, setStudents] = useState(120);
  const [premiumPct, setPremiumPct] = useState(25);

  const perStudentKobo = cfg.per_student_kobo ?? 10000;
  const signupIncome = students * perStudentKobo;
  const premOn = cfg.premium_commission.enabled;
  const premCount = Math.round((students * premiumPct) / 100);
  const premPerStudent =
    premOn && cfg.premium_commission.value
      ? cfg.premium_commission.mode === "fixed"
        ? cfg.premium_commission.value
        : Math.round((cfg.sample_plan_kobo * cfg.premium_commission.value) / 100)
      : 0;
  const premIncome = premOn ? premCount * premPerStudent : 0;
  const totalIncome = signupIncome + premIncome;
  const withdrawalsReady = Math.floor(totalIncome / Math.max(cfg.min_withdrawal_kobo, 10000));

  if (!cfg.show_rates_public || !cfg.per_student_kobo) {
    return (
      <section id="calculator" className="bg-[#FAFBFD] py-20 sm:py-24">
        <div className="st-wrap">
          <div className="rounded-3xl bg-[#0B1F44] p-8 text-white sm:p-12">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Transparent per-student payouts, paid straight to your bank
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#C9D5EA]">
                Every qualified student who joins SolutionTee CBT using your referral code adds real naira to your Partnering Hub balance.
                Create your free partner account to view live commission rates and track every student in real time.
              </p>
              <Link
                href={partnerPath("/signup", isSubdomain)}
                className="mt-7 inline-flex h-12 items-center gap-2 rounded-2xl bg-[#F2B233] px-6 text-sm font-bold text-[#0B1F44] transition-transform hover:-translate-y-0.5"
              >
                See live rates on your dashboard
                <ArrowRight size={16} weight="bold" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="calculator" className="bg-[#FAFBFD] py-20 text-[#06132B] sm:py-28">
      <div className="st-wrap">
        <motion.div
          initial={still ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease }}
          className="grid items-stretch gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]"
        >
          {/* Interactive sliders */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#DCE2EB] bg-white p-6 shadow-[0_8px_30px_-14px_rgba(11,31,68,.12)] sm:p-9">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0B1F44] sm:text-4xl">
                Estimate how much your school or centre can earn
              </h2>
              <p className="mt-3 max-w-xl text-base text-[#4F5B70]">
                Move the slider to match the number of JAMB, WAEC, or NECO candidates you teach or register each term.
              </p>

              {/* Students slider */}
              <div className="mt-8">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="students-range" className="text-sm font-bold text-[#0B1F44]">
                    Students using your referral code
                  </label>
                  <span className="rounded-xl bg-[#EEF2F9] px-3 py-1 text-lg font-bold text-[#0B1F44] tabular-nums">
                    {students.toLocaleString("en-NG")} students
                  </span>
                </div>
                <input
                  id="students-range"
                  type="range"
                  min={10}
                  max={1000}
                  step={10}
                  value={students}
                  onChange={(e) => setStudents(Number(e.target.value))}
                  className="mt-4 h-2.5 w-full cursor-pointer appearance-none rounded-full bg-[#D9E1EF] accent-[#2563B3]"
                />
                <div className="mt-2 flex justify-between text-xs font-medium text-[#6B778C] tabular-nums">
                  <span>10</span>
                  <span>250</span>
                  <span>500</span>
                  <span>1,000</span>
                </div>
              </div>

              {/* Optional Premium slider when Mini-Feature 1 is active */}
              {premOn ? (
                <div className="mt-7 border-t border-[#EAEEF4] pt-6">
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="premium-range" className="text-sm font-bold text-[#0B1F44]">
                      Share who later upgrade to Premium
                    </label>
                    <span className="rounded-xl bg-[#FDF3E0] px-3 py-1 text-sm font-bold text-[#66450C] tabular-nums">
                      {premiumPct}% ({premCount} students)
                    </span>
                  </div>
                  <input
                    id="premium-range"
                    type="range"
                    min={0}
                    max={80}
                    step={5}
                    value={premiumPct}
                    onChange={(e) => setPremiumPct(Number(e.target.value))}
                    className="mt-3.5 h-2.5 w-full cursor-pointer appearance-none rounded-full bg-[#FBE6BE] accent-[#D99A1E]"
                  />
                </div>
              ) : null}
            </div>

            {/* Quick preset buttons */}
            <div className="mt-8 flex flex-wrap gap-2">
              {[
                { label: "Small class (30)", n: 30 },
                { label: "Tutorial centre (150)", n: 150 },
                { label: "Secondary school (400)", n: 400 },
                { label: "JAMB CBT centre (800)", n: 800 },
              ].map((preset) => (
                <button
                  key={preset.n}
                  type="button"
                  onClick={() => setStudents(preset.n)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                    students === preset.n
                      ? "border-[#0B1F44] bg-[#0B1F44] text-white"
                      : "border-[#DCE2EB] bg-[#FAFBFD] text-[#384458] hover:border-[#2563B3] hover:text-[#0B1F44]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live payout readout */}
          <div className="flex flex-col justify-between rounded-3xl bg-[#0B1F44] p-7 text-white shadow-[0_24px_48px_-16px_rgba(11,31,68,.38)] sm:p-9">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#98B6DB]">
                <span>Estimated Partner Earnings</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[#F2B233]">
                  <Coins size={14} weight="fill" /> Live rates
                </span>
              </div>

              <motion.p
                key={totalIncome}
                initial={still ? false : { scale: 0.98, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.25 }}
                className="mt-4 text-4xl font-bold tracking-tight text-[#F2B233] tabular-nums sm:text-5xl"
              >
                {naira(totalIncome)}
              </motion.p>

              <div className="mt-6 space-y-3 border-t border-white/12 pt-5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#C9D5EA]">
                    Sign-up rewards ({students.toLocaleString("en-NG")} × {naira(perStudentKobo)})
                  </span>
                  <span className="font-bold text-white tabular-nums">{naira(signupIncome)}</span>
                </div>
                {premOn ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#C9D5EA]">
                      Premium bonus ({premCount} × {naira(premPerStudent)})
                    </span>
                    <span className="font-bold text-[#7FD8A6] tabular-nums">+{naira(premIncome)}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-[#98B6DB]">
                  <span className="inline-flex items-center gap-1.5">
                    <Bank size={15} weight="fill" className="text-[#F2B233]" />
                    Minimum withdrawal: {naira(cfg.min_withdrawal_kobo)} · Up to {naira(cfg.max_daily_withdrawal_kobo)}/day
                  </span>
                </div>
              </div>

              {cfg.student_discount.enabled && cfg.student_discount.pct ? (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-white/8 p-3.5 text-xs leading-relaxed text-[#DCE4F2]">
                  <Sparkle size={16} weight="fill" className="mt-0.5 shrink-0 text-[#F2B233]" />
                  <span>
                    Bonus for your students: everyone who signs up with your code also gets{" "}
                    <strong className="text-white">{cfg.student_discount.pct}% off</strong> Premium automatically.
                  </span>
                </div>
              ) : null}
            </div>

            <div className="mt-8">
              <Link
                href={partnerPath("/signup", isSubdomain)}
                className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#F2B233] px-6 text-base font-bold text-[#0B1F44] transition-transform hover:-translate-y-0.5"
              >
                Claim Your Referral Code
                <ArrowRight size={18} weight="bold" />
              </Link>
              <p className="mt-3 text-center text-xs text-[#8FA2C4]">
                {withdrawalsReady > 0
                  ? `That crosses the ${naira(cfg.min_withdrawal_kobo)} withdrawal threshold easily.`
                  : `Reach ${naira(cfg.min_withdrawal_kobo)} to unlock bank withdrawals.`}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
