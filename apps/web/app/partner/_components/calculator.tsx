"use client";
import Link from "next/link";
import { useState } from "react";
import { Count, Reveal } from "./effects";
import { ArrowRight, Bank, Wallet, CheckCircle } from "@phosphor-icons/react";
import { naira } from "@/lib/money";
import { partnerPath, QUALIFY_LABEL, type PartnerPublicConfig } from "@/lib/partner-shared";

export function EarningsCalculator({ cfg, isSubdomain }: { cfg: PartnerPublicConfig; isSubdomain: boolean }) {
  const [students, setStudents] = useState(100);
  const [pct, setPct] = useState(20);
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
  const total = base + extra;
  const threshold = cfg.min_withdrawal_kobo;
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
              ? "See current rates and track active students in your partner dashboard."
              : "Existing partners can still log in to check their accounts."}
          </p>
          {action}
        </div>
      </section>
    );

  return (
    <section id="calculator" className="hub-calculator st-sec">
      <div className="hub-wrap">
        <Reveal className="text-center">
          <p className="hub-kicker">Earnings calculator</p>
          <h2 className="hub-heading">
            What could your <em>class earn you?</em>
          </h2>
          <p className="hub-lead mx-auto max-w-2xl">
            Start with one class or count your whole centre. Adjust the numbers to estimate your activation rewards and
            Premium commissions.
          </p>
        </Reveal>
        <Reveal index={1} className="hub-estimator">
          <div className="hub-controls">
            <div className="flex items-center justify-between gap-4">
              <label className="text-lg font-bold" htmlFor="students-range">
                Active students
              </label>
              <span className="rounded-xl bg-info-soft px-4 py-2 text-xl font-bold text-on-info-soft tabular-nums">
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
              className="hub-slider"
              style={{ "--fill": `${(students - 10) / 9.9}%` } as React.CSSProperties}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>10</span>
              <span>1,000</span>
            </div>
            <div className="hub-pocket" aria-hidden="true">
              Estimated earnings{" "}
              <strong>
                <Count money value={total} />
              </strong>
            </div>
            <div className="hub-presets">
              {[30, 100, 400, 800].map((n) => (
                <button
                  key={n}
                  aria-pressed={students === n}
                  onClick={() => setStudents(n)}
                  className="rounded-xl border py-3 text-sm font-bold hover:border-current aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {n} students
                </button>
              ))}
            </div>
            {perUpgrade > 0 && (
              <div className="mt-6 border-t pt-5">
                <label className="flex justify-between gap-3 text-sm font-bold" htmlFor="premium-range">
                  Students who purchase Premium{" "}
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
                  className="hub-slider"
                  style={{ "--fill": `${pct / 0.8}%` } as React.CSSProperties}
                />
                {bonus.mode === "percent" && (
                  <p className="text-xs text-muted-foreground">
                    Based on a {naira(cfg.sample_plan_kobo)} Premium plan.
                  </p>
                )}
              </div>
            )}
            <div className="mt-6 border-t pt-5">
              <p className="text-base font-bold">{naira(rate)} activation reward per active student</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {QUALIFY_LABEL[cfg.qualify_on].detail}
              </p>
            </div>
          </div>
          <div className="hub-result">
            <p className="mb-2 flex items-center gap-2 font-bold">
              <Wallet size={22} weight="duotone" /> Estimated earnings
            </p>
            <output>
              <Count value={total} money />
            </output>
            <div className="hub-meter" aria-hidden>
              {Array.from({ length: 40 }, (_, i) => (
                <span
                  key={i}
                  data-filled={total / threshold > i / 40}
                  style={{ height: `${24 + i * 1.88}%`, transitionDelay: `${i * 6}ms`, animationDelay: `${i * 20}ms` }}
                />
              ))}
            </div>
            <p className="flex items-center gap-2 text-sm font-bold text-white">
              {total >= threshold ? (
                <>
                  <CheckCircle weight="fill" size={20} className="text-[#74efbe]" />
                  Withdrawal minimum reached
                </>
              ) : (
                <>{naira(threshold - total)} to reach the withdrawal minimum</>
              )}
            </p>
            <div className="my-4 space-y-3 border-y border-white/25 py-4 text-sm">
              <p className="flex justify-between gap-2">
                <span>Activation ({students} × {naira(rate)})</span> <strong>{naira(base)}</strong>
              </p>
              {perUpgrade > 0 && (
                <p className="flex justify-between gap-2">
                  <span>Premium commission ({upgrades} × {naira(perUpgrade)})</span> <strong>+{naira(extra)}</strong>
                </p>
              )}
            </div>
            <p className="flex items-start gap-2 text-sm leading-relaxed">
              <Bank className="shrink-0" size={20} />
              Withdraw from {naira(cfg.min_withdrawal_kobo)}, up to {naira(cfg.max_daily_withdrawal_kobo)} per day.
            </p>
            {action}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
