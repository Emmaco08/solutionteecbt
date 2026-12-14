"use client";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Brand } from "../_components/brand";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  Bank,
  Check,
  Clock,
  Coins,
  Copy,
  Gift,
  Image as ImageIcon,
  LockSimple,
  SealCheck,
  SignOut,
  UsersThree,
  Wallet,
  WarningCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { naira } from "@/lib/money";
import { INDUSTRY_LABEL, QUALIFY_LABEL, type PartnerDashboardPayload } from "@/lib/partner-shared";
import { partnerSignOut } from "../actions";
import { PartnerFlyerModal } from "./flyer-modal";
import { WithdrawModal } from "./withdraw-modal";

type TabKey = "students" | "ledger" | "withdrawals";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });

export function PartnerDashboardClient({
  data,
  isSubdomain,
}: {
  data: Required<
    Pick<PartnerDashboardPayload, "partner" | "settings" | "summary" | "referrals" | "ledger" | "withdrawals">
  >;
  isSubdomain: boolean;
}) {
  const router = useRouter();
  const { partner, settings, summary, referrals, ledger, withdrawals } = data;
  const [tab, setTab] = useState<TabKey>("students");
  const [copied, setCopied] = useState(false);
  const [flyerOpen, setFlyerOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const canWithdraw =
    partner.status === "active" &&
    settings.enabled &&
    summary.available_kobo >= settings.min_withdrawal_kobo &&
    summary.remaining_daily_kobo >= settings.min_withdrawal_kobo;

  const progressPct = Math.min(
    100,
    Math.max(0, Math.floor((summary.available_kobo / Math.max(settings.min_withdrawal_kobo, 1)) * 100)),
  );
  const discountPct = settings.student_discount.enabled ? settings.student_discount.pct : null;
  const qualifyMeta = QUALIFY_LABEL[settings.qualify_on] ?? QUALIFY_LABEL.first_test;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(partner.referral_code);
      setCopied(true);
      toast.success(`Copied ${partner.referral_code}`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy automatically. Long-press the code to copy.");
    }
  }

  function shareWhatsApp() {
    const discLine = discountPct
      ? `\nUse my referral code *${partner.referral_code}* when signing up to also get *${discountPct}% off* Premium!`
      : `\nUse my referral code *${partner.referral_code}* when creating your account.`;
    const msg = `Preparing for JAMB, WAEC or NECO?\n\nDownload SolutionTee CBT (33,000+ real past questions, explanations, study notes & AI tutor): https://cbt.solutiontee.com${discLine}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  const [query, setQuery] = useState("");
  const students = referrals.filter((r) =>
    [r.student_label, r.email_masked, r.status].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const stats = [
    {
      label: "Qualified students",
      value: summary.qualified_count,
      note: `${summary.pending_count} pending`,
      icon: UsersThree,
      color: "bg-info-soft text-on-info-soft",
    },
    {
      label: "Total earned",
      value: naira(summary.total_earned_kobo),
      note: "Lifetime rewards",
      icon: Coins,
      color: "bg-gold-soft text-on-gold-soft",
    },
    {
      label: "Paid out",
      value: naira(summary.total_withdrawn_kobo),
      note: "Sent to your bank",
      icon: Bank,
      color: "bg-success-soft text-success",
    },
    {
      label: "Premium bonuses",
      value: naira(summary.premium_earned_kobo),
      note: settings.premium_commission.enabled ? `${summary.premium_students_count} upgrades` : "Currently off",
      icon: Gift,
      color: "bg-violet-100 text-violet-700",
    },
  ];
  const activity = [
    { key: "students", label: "Students", count: referrals.length },
    { key: "ledger", label: "Ledger", count: ledger.length },
    { key: "withdrawals", label: "Withdrawals", count: withdrawals.length },
  ] as const;
  const bonus = settings.premium_commission;
  const still = useReducedMotion();

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b bg-card">
        <div className="hub-wrap flex h-[72px] items-center justify-between gap-1">
          <Brand isSubdomain={isSubdomain} />
          <form action={partnerSignOut}>
            <button
              type="submit"
              className="flex min-h-12 min-w-10 items-center justify-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground"
              aria-label="Log out"
            >
              <SignOut size={20} weight="bold" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </form>
        </div>
      </header>

      <main className="hub-wrap space-y-5 py-7 sm:py-10">
        <div className="hub-enter mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 break-words">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome, {partner.full_name.trim().split(" ")[0]}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {partner.organization_name || partner.full_name} · {INDUSTRY_LABEL[partner.industry] ?? partner.industry}
            </p>
          </div>
          {partner.trusted_centre && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-2 text-xs font-bold text-success">
              <SealCheck size={18} weight="fill" /> Trusted Centre
            </span>
          )}
        </div>
        {!settings.enabled && (
          <p className="rounded-xl bg-warning-soft p-4 text-sm text-on-warning-soft">
            Referrals and withdrawals are currently paused.
          </p>
        )}
        {/* Account status warning if not active */}
        {partner.status !== "active" ? (
          <div className="flex items-start gap-3 rounded-2xl border border-[#F6C970] bg-[#FDF3E0] p-4 text-sm text-[#66450C]">
            <WarningCircle size={20} weight="fill" className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">
                {partner.status === "pending_approval"
                  ? "Your partner account is pending review"
                  : partner.status === "paused"
                    ? "Your partner account is temporarily paused"
                    : "Your partner account has been disabled"}
              </p>
              <p className="mt-0.5 text-xs">
                {partner.paused_reason ||
                  (partner.status === "pending_approval"
                    ? "Our team will approve your account shortly. Your referral code is reserved below."
                    : "Contact support@mail.solutiontee.com if you need help.")}
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="hub-enter hub-banner flex min-w-0 flex-col justify-between gap-6 rounded-[22px] p-6 text-white sm:p-8">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <Wallet weight="duotone" size={23} /> Available balance
              </h2>
              <p className="mt-3 text-[clamp(32px,4vw,50px)] leading-tight font-bold tracking-tight break-all tabular-nums">
                {naira(summary.available_kobo)}
              </p>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span>Withdrawal minimum of {naira(settings.min_withdrawal_kobo)}</span>
                <strong>{progressPct}%</strong>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/20">
                <div
                  className="hub-progress h-full origin-left rounded-full bg-gold"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-blue-100">
                {naira(summary.remaining_daily_kobo)} left of your {naira(settings.max_daily_withdrawal_kobo)} daily
                limit
              </p>
            </div>
            <div>
              <button
                type="button"
                disabled={!canWithdraw}
                onClick={() => setWithdrawOpen(true)}
                className="hub-btn hub-gold w-full"
              >
                {canWithdraw ? (
                  <>
                    Withdraw to bank <ArrowUpRight size={17} weight="bold" />
                  </>
                ) : (
                  <>
                    <LockSimple size={18} weight="bold" />
                    {!settings.enabled || partner.status !== "active"
                      ? "Withdrawals unavailable"
                      : summary.available_kobo < settings.min_withdrawal_kobo
                        ? `Earn ${naira(settings.min_withdrawal_kobo - summary.available_kobo)} more to withdraw`
                        : "Daily limit reached"}
                  </>
                )}
              </button>
              {partner.bank_name && partner.account_number && (
                <p className="mt-2 text-center text-xs text-blue-100">
                  {partner.bank_name} · {partner.account_number}
                </p>
              )}
            </div>
          </section>
          <section
            className="hub-enter hub-panel flex flex-col justify-between gap-5 p-6 sm:p-8"
            style={{ animationDelay: "60ms" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold tracking-tight">Your referral code</h2>
              <span className="rounded-full bg-success-soft px-3 py-1.5 text-xs font-bold text-on-success-soft">
                {naira(settings.per_student_kobo)} per qualified student
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-[var(--hub-blue)] bg-info-soft p-3 pl-4">
              <p className="font-mono text-2xl font-bold tracking-wider break-all text-on-info-soft select-all sm:text-3xl">
                {partner.referral_code}
              </p>
              <button className="hub-btn max-sm:grow" onClick={copyCode}>
                {copied ? <Check size={18} weight="bold" /> : <Copy size={18} weight="bold" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Students enter this code when they sign up. {qualifyMeta.detail}
            </p>
            {(bonus.enabled || discountPct != null) && (
              <div className="flex flex-wrap gap-3 text-xs font-bold">
                {bonus.enabled && (
                  <span>Premium bonus · {bonus.mode === "fixed" ? naira(bonus.value) : `${bonus.value}%`}</span>
                )}
                {discountPct != null && <span>Student discount · {discountPct}%</span>}
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <button onClick={shareWhatsApp} className="hub-btn hub-outline grow">
                <Image src="/third-party/whatsapp.svg" alt="" width={21} height={21} /> Share on WhatsApp
              </button>
              <button onClick={() => setFlyerOpen(true)} className="hub-btn hub-outline grow">
                <ImageIcon size={19} weight="duotone" />
                Printable flyer
              </button>
            </div>
          </section>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {stats.map(({ label, value, note, icon: Icon, color }, i) => (
            <div key={label} className="hub-panel hub-enter p-4 sm:p-5" style={{ animationDelay: `${100 + i * 50}ms` }}>
              <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-muted-foreground">
                <span className={`grid size-9 place-items-center rounded-xl ${color}`}>
                  <Icon size={21} weight="duotone" />
                </span>
                {label}
              </div>
              <p className="mt-3 text-xl font-bold tracking-tight break-all tabular-nums sm:text-2xl">{value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{note}</p>
            </div>
          ))}
        </div>
        <section className="hub-panel hub-enter" style={{ animationDelay: "180ms" }}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-6">
            <h2 className="text-lg font-bold">Recent activity</h2>
            <div className="flex rounded-xl bg-muted p-1 max-sm:w-full" role="group" aria-label="Activity view">
              {activity.map(({ key, label, count }) => (
                <button
                  key={key}
                  aria-pressed={key === tab}
                  onClick={() => setTab(key)}
                  className="relative isolate min-h-10 flex-1 rounded-lg px-2 text-xs font-bold text-muted-foreground aria-pressed:text-foreground sm:px-4 sm:text-sm"
                >
                  {tab === key && (
                    <motion.span
                      layoutId="partner-activity"
                      className="absolute inset-0 -z-10 rounded-lg bg-card shadow-sm"
                      transition={{ duration: still ? 0 : 0.25 }}
                    />
                  )}
                  {label}
                  <span className="ml-1.5 hidden text-xs text-muted-foreground sm:inline">{count}</span>
                </button>
              ))}
            </div>
          </div>
          <div key={tab} className="hub-enter p-4 sm:p-6">
            {tab === "students" && referrals.length > 0 && (
              <input
                className="hub-input mb-5 max-w-sm"
                type="search"
                value={query}
                aria-label="Search recent students"
                placeholder="Search recent students or status"
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            {tab === "students" ? (
              referrals.length === 0 ? (
                <div className="py-12 text-center">
                  <UsersThree size={36} className="mx-auto text-[#98A3B5]" />
                  <p className="mt-3 text-base font-bold text-foreground">No students have used your code yet</p>
                  <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                    Share <strong className="font-mono text-foreground">{partner.referral_code}</strong> on WhatsApp or
                    print your flyer for your classroom or centre.
                  </p>
                </div>
              ) : students.length === 0 ? (
                <p className="py-6 text-sm text-muted-foreground">No recent students match your search.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="hub-table w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs font-bold text-muted-foreground">
                        <th className="pb-3 pr-4">Student</th>
                        <th className="pb-3 pr-4">Joined</th>
                        <th className="pb-3 pr-4">Status</th>
                        <th className="pb-3 text-right">Earned</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {students.map((r) => (
                        <tr key={r.id}>
                          <td className="py-3.5 pr-4">
                            <p className="font-bold text-foreground">{r.student_label}</p>
                            <p className="text-xs text-muted-foreground">{r.email_masked}</p>
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-muted-foreground tabular-nums">
                            {fmtDate(r.created_at)}
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                                r.status === "qualified"
                                  ? "bg-[#ECFAF2] text-[#0F6B3F]"
                                  : r.status === "blocked"
                                    ? "bg-[#FDEEEE] text-[#921F1F]"
                                    : "bg-[#FFF5E8] text-[#8F4B08]"
                              }`}
                            >
                              {r.status === "qualified"
                                ? "Qualified"
                                : r.status === "blocked"
                                  ? "Not counted"
                                  : "Pending"}
                            </span>
                            {r.reason ? <p className="mt-1 text-xs text-muted-foreground">{r.reason}</p> : null}
                          </td>
                          <td className="py-3.5 text-right font-bold tabular-nums">
                            <span className="text-foreground">{naira(r.signup_reward_kobo + r.premium_kobo)}</span>
                            {r.premium_kobo > 0 ? (
                              <span className="block text-[11px] font-semibold text-success">
                                incl. {naira(r.premium_kobo)} Premium
                              </span>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : null}

            {tab === "ledger" ? (
              ledger.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  Your earnings and withdrawal entries will appear here as soon as students qualify.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {ledger.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{l.note}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{fmtDate(l.created_at)}</p>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-bold tabular-nums ${
                          l.amount_kobo >= 0 ? "text-success" : "text-foreground"
                        }`}
                      >
                        {l.amount_kobo >= 0 ? `+${naira(l.amount_kobo)}` : `-${naira(Math.abs(l.amount_kobo))}`}
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : null}

            {tab === "withdrawals" ? (
              withdrawals.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No withdrawals yet. Once your balance hits {naira(settings.min_withdrawal_kobo)}, tap{" "}
                  <strong>Withdraw to bank</strong> above.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {withdrawals.map((w) => (
                    <div key={w.id} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold text-foreground tabular-nums">
                            {naira(w.amount_kobo)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              w.status === "paid"
                                ? "bg-[#ECFAF2] text-[#0F6B3F]"
                                : w.status === "failed" || w.status === "rejected"
                                  ? "bg-[#FDEEEE] text-[#921F1F]"
                                  : "bg-[#E7EEF7] text-[#194783]"
                            }`}
                          >
                            {w.status === "paid"
                              ? "Paid"
                              : w.status === "processing"
                                ? "Sending via Paystack"
                                : w.status === "pending"
                                  ? "Pending review"
                                  : w.status === "rejected"
                                    ? "Rejected (refunded)"
                                    : "Failed (refunded)"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {w.bank_name} · {w.account_masked} ({w.account_name})
                        </p>
                        {w.admin_note || w.fail_reason ? (
                          <p className="mt-1 text-xs text-[#8F4B08]">{w.admin_note || w.fail_reason}</p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                        <Clock size={14} />
                        {fmtDate(w.paid_at ?? w.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : null}
          </div>
        </section>
      </main>

      <PartnerFlyerModal
        open={flyerOpen}
        onClose={() => setFlyerOpen(false)}
        partnerName={partner.full_name}
        orgName={partner.organization_name}
        referralCode={partner.referral_code}
        discountPct={discountPct}
      />

      <WithdrawModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        onSuccess={() => router.refresh()}
        availableKobo={summary.available_kobo}
        minKobo={settings.min_withdrawal_kobo}
        remainingDailyKobo={summary.remaining_daily_kobo}
        maxDailyKobo={settings.max_daily_withdrawal_kobo}
        payoutMode={settings.payout_mode}
        savedBank={{
          code: partner.bank_code,
          name: partner.bank_name,
          accountNumber: partner.account_number_raw,
          accountName: partner.account_name,
        }}
      />
    </div>
  );
}
