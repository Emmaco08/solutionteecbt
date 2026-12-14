"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowRight, Bank, Calculator } from "@phosphor-icons/react";
import { naira } from "@/lib/money";
import { partnerPath, QUALIFY_LABEL, type PartnerPublicConfig } from "@/lib/partner-shared";

function Estimate({ total }: { total: number }) {
  const amount = useMotionValue(total);
  const formatted = useTransform(amount, naira);
  const still = useReducedMotion();
  useEffect(() => {
    const animation = animate(amount, total, { duration: still ? 0 : 0.28, ease: "easeOut" });
    return () => animation.stop();
  }, [total, amount, still]);
  return (
    <output className="block text-[clamp(30px,4vw,54px)] font-bold tracking-tight text-gold tabular-nums">
      <span className="sr-only">{naira(total)}</span>
      <motion.span aria-hidden>{formatted}</motion.span>
    </output>
  );
}

export function EarningsCalculator({ cfg, isSubdomain }: { cfg: PartnerPublicConfig; isSubdomain: boolean }) {
  const [students, setStudents] = useState(120);
  const [pct, setPct] = useState(25);
  const rate = cfg.show_rates_public ? cfg.per_student_kobo : null;
  const bonus = cfg.premium_commission;
  const upgrades = Math.round((students * pct) / 100);
  const perUpgrade =
    bonus.enabled && bonus.value
      ? bonus.mode === "fixed"
        ? bonus.value
        : Math.round((cfg.sample_plan_kobo * bonus.value) / 100)
      : 0;
  const extra = upgrades * perUpgrade;
  const base = students * (rate ?? 0);
  const action = (
    <Link href={partnerPath(cfg.enabled ? "/signup" : "/login", isSubdomain)} className="hub-btn hub-gold mt-6">
      {cfg.enabled ? "Get my referral code" : "Partner login"}
      <ArrowRight size={18} weight="bold" />
    </Link>
  );
  if (!rate || !cfg.enabled)
    return (
      <section id="calculator" className="hub-wrap st-sec">
        <div className="hub-banner rounded-3xl p-9 text-white">
          <h2 className="hub-heading">{cfg.enabled ? "Your partner rewards" : "Registration is paused"}</h2>
          <p className="mt-4">
            {cfg.enabled
              ? "See current rates and track qualified students in your partner dashboard."
              : "Existing partners can still log in to check their accounts."}
          </p>
          {action}
        </div>
      </section>
    );

  return (
    <section id="calculator" className="hub-wrap st-sec grid items-center gap-9 lg:grid-cols-2 lg:gap-20">
      <div>
        <p className="hub-kicker">Earnings calculator</p>
        <h2 className="hub-heading">How much could you earn?</h2>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          Each qualified student is worth <strong>{naira(rate)}</strong>. {QUALIFY_LABEL[cfg.qualify_on].detail}
        </p>
        <div className="mt-7 flex items-center justify-between gap-3 font-bold">
          <label htmlFor="students-range">Qualified students</label>
          <span className="rounded-lg bg-info-soft px-3 py-1 text-on-info-soft tabular-nums">
            {students.toLocaleString("en-NG")}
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
          className="h-10 w-full cursor-pointer accent-[var(--hub-blue)]"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>10</span>
          <span>1,000</span>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {[30, 150, 400, 800].map((n) => (
            <button
              key={n}
              aria-pressed={students === n}
              onClick={() => setStudents(n)}
              className="rounded-xl border px-3 py-3 text-sm font-bold hover:border-current aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {n} students
            </button>
          ))}
        </div>
        {perUpgrade > 0 && (
          <div className="mt-6 border-t pt-5">
            <label className="flex justify-between gap-3 text-sm font-bold" htmlFor="premium-range">
              Premium upgrades{" "}
              <span>
                {pct}% ({upgrades})
              </span>
            </label>
            <input
              id="premium-range"
              type="range"
              min={0}
              max={80}
              step={5}
              value={pct}
              onChange={(e) => setPct(Number(e.target.value))}
              className="h-10 w-full cursor-pointer accent-gold"
            />
            {bonus.mode === "percent" && (
              <p className="text-xs text-muted-foreground">Based on a {naira(cfg.sample_plan_kobo)} Premium plan.</p>
            )}
          </div>
        )}
      </div>
      <div className="hub-banner rounded-3xl p-6 text-white sm:p-10">
        <p className="mb-2 flex items-center gap-2 font-bold">
          <Calculator size={22} weight="duotone" /> Estimated earnings
        </p>
        <Estimate total={base + extra} />
        <div className="my-6 space-y-3 border-y border-white/25 py-5 text-sm">
          <p className="flex justify-between gap-2">
            {students} students × {naira(rate)} <strong>{naira(base)}</strong>
          </p>
          {perUpgrade > 0 && (
            <p className="flex justify-between gap-2">
              {upgrades} upgrades × {naira(perUpgrade)} <strong>+{naira(extra)}</strong>
            </p>
          )}
        </div>
        <p className="flex items-start gap-2 text-sm leading-relaxed">
          <Bank className="shrink-0" size={20} />
          Withdraw from {naira(cfg.min_withdrawal_kobo)}, up to {naira(cfg.max_daily_withdrawal_kobo)} per day.
        </p>
        {action}
      </div>
    </section>
  );
}
