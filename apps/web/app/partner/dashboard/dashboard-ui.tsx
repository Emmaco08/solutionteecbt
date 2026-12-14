"use client";
import Link from "next/link";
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
import {
  INDUSTRY_LABEL,
  partnerPath,
  QUALIFY_LABEL,
  type PartnerDashboardPayload,
} from "@/lib/partner-shared";
import { partnerSignOut } from "../actions";
import { PartnerFlyerModal } from "./flyer-modal";
import { WithdrawModal } from "./withdraw-modal";

type TabKey = "students" | "ledger" | "withdrawals";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

export function PartnerDashboardClient({
  data,
  isSubdomain,
}: {
  data: Required<Pick<PartnerDashboardPayload, "partner" | "settings" | "summary" | "referrals" | "ledger" | "withdrawals">>;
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

  const progressPct = Math.min(100, Math.round((summary.available_kobo / Math.max(settings.min_withdrawal_kobo, 1)) * 100));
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

  return (
    <div className="min-h-dvh bg-[#F4F6FA] text-[#06132B]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DCE2EB] bg-white/95 backdrop-blur-sm">
        <div className="st-wrap flex h-16 items-center justify-between gap-3">
          <Link href={partnerPath("/", isSubdomain)} className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/favicon.svg" alt="" className="size-9 rounded-xl" />
            <div className="leading-tight">
              <span className="block text-sm font-bold text-[#0B1F44]">SolutionTee Partnering Hub</span>
              <span className="block text-[11px] text-[#4F5B70]">
                {partner.organization_name || partner.full_name} · {INDUSTRY_LABEL[partner.industry] ?? partner.industry}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            {partner.trusted_centre ? (
              <span className="hidden items-center gap-1 rounded-full bg-[#ECFAF2] px-2.5 py-1 text-xs font-bold text-[#0F6B3F] sm:inline-flex">
                <SealCheck size={14} weight="fill" /> Trusted Centre
              </span>
            ) : null}
            <form action={partnerSignOut}>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DCE2EB] bg-white px-3 text-xs font-bold text-[#384458] hover:bg-[#F4F6FA]"
              >
                <SignOut size={15} weight="bold" />
                <span>Log out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="st-wrap space-y-6 py-6 sm:py-8">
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

        {/* Top Spotlight: Referral Code + Withdraw Progress */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)]">
          {/* Referral code hero card */}
          <section className="relative overflow-hidden rounded-3xl bg-[#0B1F44] p-6 text-white shadow-[0_20px_44px_-18px_rgba(11,31,68,.45)] sm:p-7">
            <div
              className="pointer-events-none absolute -right-24 -top-24 size-72 bg-[radial-gradient(closest-side,rgba(242,178,51,.22),transparent)]"
              aria-hidden
            />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-lg font-bold text-white sm:text-xl">Your Partner Referral Code</h1>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#F9D99A] tabular-nums">
                  {naira(settings.per_student_kobo)} / qualified student
                </span>
              </div>

              <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#F2B233]/35 bg-[#06132B]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-2xl font-bold tracking-[0.12em] text-[#F2B233] sm:text-3xl">
                    {partner.referral_code}
                  </p>
                  <p className="mt-1 text-xs text-[#98B6DB]">
                    Students enter this code when signing up on SolutionTee CBT ({qualifyMeta.short.toLowerCase()}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F2B233] px-4 text-sm font-bold text-[#0B1F44] transition-transform hover:-translate-y-0.5"
                >
                  {copied ? <Check size={16} weight="bold" /> : <Copy size={16} weight="bold" />}
                  {copied ? "Copied!" : "Copy Code"}
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={shareWhatsApp}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1FA463] px-4 text-xs font-bold text-white hover:bg-[#14874F]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/third-party/whatsapp.svg" alt="" className="size-4 brightness-0 invert" />
                  Share on WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setFlyerOpen(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/18 bg-white/8 px-4 text-xs font-bold text-white hover:bg-white/15"
                >
                  <ImageIcon size={16} weight="bold" />
                  Download Printable Flyer
                </button>
              </div>

              {(settings.premium_commission.enabled || settings.student_discount.enabled) ? (
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-[#C9D5EA]">
                  {settings.premium_commission.enabled ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-2.5 py-1">
                      <Gift size={14} weight="fill" className="text-[#F2B233]" />
                      Premium bonus:{" "}
                      <strong className="text-white">
                        {settings.premium_commission.mode === "fixed"
                          ? naira(settings.premium_commission.value)
                          : `${settings.premium_commission.value}%`}
                      </strong>
                    </span>
                  ) : null}
                  {settings.student_discount.enabled ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-2.5 py-1">
                      <Coins size={14} weight="fill" className="text-[#7FD8A6]" />
                      Your students get <strong className="text-white">{settings.student_discount.pct}% off</strong> Premium
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>

          {/* Withdrawal Progress & CTA Panel */}
          <section className="flex flex-col justify-between rounded-3xl border border-[#DCE2EB] bg-white p-6 shadow-xs">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#4F5B70]">Available Balance</span>
                <Wallet size={20} weight="fill" className="text-[#2563B3]" />
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#0B1F44] tabular-nums">
                {naira(summary.available_kobo)}
              </p>

              {/* Progress bar toward minimum withdrawal */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#4F5B70]">Minimum withdrawal: {naira(settings.min_withdrawal_kobo)}</span>
                  <span className={summary.available_kobo >= settings.min_withdrawal_kobo ? "text-[#14874F]" : "text-[#2563B3]"}>
                    {progressPct}%
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EAEEF4]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      summary.available_kobo >= settings.min_withdrawal_kobo ? "bg-[#1FA463]" : "bg-[#2563B3]"
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[#6B778C]">
                  Daily limit: {naira(settings.max_daily_withdrawal_kobo)}/day · Remaining today:{" "}
                  <strong className="text-[#0B1F44] tabular-nums">{naira(summary.remaining_daily_kobo)}</strong>
                </p>
              </div>
            </div>

            <div className="mt-5">
              <button
                type="button"
                disabled={!canWithdraw}
                onClick={() => setWithdrawOpen(true)}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0B1F44] px-5 text-sm font-bold text-white transition-colors hover:bg-[#13284F] disabled:cursor-not-allowed disabled:bg-[#DCE2EB] disabled:text-[#6B778C]"
              >
                {summary.available_kobo < settings.min_withdrawal_kobo ? (
                  <>
                    <LockSimple size={16} weight="bold" />
                    Earn {naira(settings.min_withdrawal_kobo - summary.available_kobo)} more to withdraw
                  </>
                ) : (
                  <>
                    <Bank size={17} weight="fill" className="text-[#F2B233]" />
                    Withdraw to Nigerian Bank
                    <ArrowUpRight size={16} weight="bold" />
                  </>
                )}
              </button>
              {partner.bank_name && partner.account_number ? (
                <p className="mt-2.5 text-center text-[11px] text-[#6B778C]">
                  Saved bank: {partner.bank_name} ({partner.account_number})
                </p>
              ) : null}
            </div>
          </section>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#DCE2EB] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#4F5B70]">
              <span>Qualified Students</span>
              <UsersThree size={18} weight="fill" className="text-[#2563B3]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0B1F44] tabular-nums">{summary.qualified_count}</p>
            <p className="mt-0.5 text-xs text-[#6B778C] tabular-nums">{summary.pending_count} pending qualification</p>
          </div>

          <div className="rounded-2xl border border-[#DCE2EB] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#4F5B70]">
              <span>Total Earned</span>
              <Coins size={18} weight="fill" className="text-[#D99A1E]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0B1F44] tabular-nums">{naira(summary.total_earned_kobo)}</p>
            <p className="mt-0.5 text-xs text-[#6B778C]">Lifetime partner rewards</p>
          </div>

          <div className="rounded-2xl border border-[#DCE2EB] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#4F5B70]">
              <span>Total Paid Out</span>
              <Bank size={18} weight="fill" className="text-[#14874F]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#14874F] tabular-nums">{naira(summary.total_withdrawn_kobo)}</p>
            <p className="mt-0.5 text-xs text-[#6B778C]">Sent to your bank</p>
          </div>

          <div className="rounded-2xl border border-[#DCE2EB] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#4F5B70]">
              <span>Premium Bonuses</span>
              <Gift size={18} weight="fill" className="text-[#2563B3]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0B1F44] tabular-nums">{naira(summary.premium_earned_kobo)}</p>
            <p className="mt-0.5 text-xs text-[#6B778C] tabular-nums">
              {settings.premium_commission.enabled
                ? `${summary.premium_students_count} Premium upgrades`
                : "Bonus currently off"}
            </p>
          </div>
        </div>

        {/* Activity Tabs */}
        <section className="rounded-3xl border border-[#DCE2EB] bg-white shadow-xs">
          <div className="flex flex-wrap items-center gap-1 border-b border-[#EAEEF4] px-4 pt-3 sm:px-6">
            {([
              ["students", `Referred Students (${referrals.length})`],
              ["ledger", `Earnings Ledger (${ledger.length})`],
              ["withdrawals", `Withdrawals (${withdrawals.length})`],
            ] as [TabKey, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`relative px-4 py-3 text-sm font-bold transition-colors ${
                  tab === key ? "text-[#0B1F44]" : "text-[#6B778C] hover:text-[#0B1F44]"
                }`}
              >
                {label}
                {tab === key ? <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#F2B233]" /> : null}
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-6">
            {tab === "students" ? (
              referrals.length === 0 ? (
                <div className="py-12 text-center">
                  <UsersThree size={36} className="mx-auto text-[#98A3B5]" />
                  <p className="mt-3 text-base font-bold text-[#0B1F44]">No students have used your code yet</p>
                  <p className="mx-auto mt-1 max-w-md text-sm text-[#4F5B70]">
                    Share <strong className="font-mono text-[#0B1F44]">{partner.referral_code}</strong> on WhatsApp or print your flyer for your classroom or centre.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#EAEEF4] text-xs font-bold text-[#6B778C]">
                        <th className="pb-3 pr-4">Student</th>
                        <th className="pb-3 pr-4">Joined</th>
                        <th className="pb-3 pr-4">Status</th>
                        <th className="pb-3 text-right">Earned</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEEF4]">
                      {referrals.map((r) => (
                        <tr key={r.id}>
                          <td className="py-3.5 pr-4">
                            <p className="font-bold text-[#0B1F44]">{r.student_label}</p>
                            <p className="text-xs text-[#6B778C]">{r.email_masked}</p>
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-[#4F5B70] tabular-nums">{fmtDate(r.created_at)}</td>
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
                              {r.status === "qualified" ? "Qualified" : r.status === "blocked" ? "Not counted" : "Pending"}
                            </span>
                            {r.reason ? <p className="mt-1 text-xs text-[#6B778C]">{r.reason}</p> : null}
                          </td>
                          <td className="py-3.5 text-right font-bold tabular-nums">
                            <span className="text-[#0B1F44]">{naira(r.signup_reward_kobo + r.premium_kobo)}</span>
                            {r.premium_kobo > 0 ? (
                              <span className="block text-[11px] font-semibold text-[#14874F]">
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
                <div className="py-12 text-center text-sm text-[#4F5B70]">
                  Your earnings and withdrawal entries will appear here as soon as students qualify.
                </div>
              ) : (
                <div className="divide-y divide-[#EAEEF4]">
                  {ledger.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div>
                        <p className="text-sm font-semibold text-[#0B1F44]">{l.note}</p>
                        <p className="mt-0.5 text-xs text-[#6B778C]">{fmtDate(l.created_at)}</p>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-bold tabular-nums ${
                          l.amount_kobo >= 0 ? "text-[#14874F]" : "text-[#0B1F44]"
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
                <div className="py-12 text-center text-sm text-[#4F5B70]">
                  No withdrawals yet. Once your balance hits {naira(settings.min_withdrawal_kobo)}, tap{" "}
                  <strong>Withdraw to Nigerian Bank</strong> above.
                </div>
              ) : (
                <div className="divide-y divide-[#EAEEF4]">
                  {withdrawals.map((w) => (
                    <div key={w.id} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold text-[#0B1F44] tabular-nums">{naira(w.amount_kobo)}</span>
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
                        <p className="mt-1 text-xs text-[#4F5B70]">
                          {w.bank_name} · {w.account_masked} ({w.account_name})
                        </p>
                        {w.admin_note || w.fail_reason ? (
                          <p className="mt-1 text-xs text-[#8F4B08]">{w.admin_note || w.fail_reason}</p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-[#6B778C] tabular-nums">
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
