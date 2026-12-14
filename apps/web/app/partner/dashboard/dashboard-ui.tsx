"use client";
import "./dashboard.css";
import { ThemeToggle } from "../_components/theme";
import { motion, useReducedMotion } from "motion/react";
import { Brand } from "../_components/brand";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  Bank,
  Check,
  Clock,
  SquaresFour,
  ChartLineUp,
  Question,
  CaretRight,
  Eye,
  EyeSlash,
  PaperPlaneTilt,
  WhatsappLogo,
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
import { invitation, PartnerFlyerModal } from "./flyer-modal";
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
    const msg = invitation(partner.referral_code, discountPct);
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  const still = useReducedMotion();
  const bonus = settings.premium_commission;
  const [view, setView] = useState<TabKey | "overview">("overview");
  const tab = view === "overview" ? "students" : view;
  const [hidden, setHidden] = useState(false);
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const students = referrals
    .filter((r) => [r.student_label, r.email_masked, r.status].join(" ").toLowerCase().includes(search))
    .slice(0, view === "overview" ? 5 : undefined);
  const nav = [
    ["overview", "Overview", SquaresFour],
    ["students", "Students", UsersThree],
    ["ledger", "Earnings", ChartLineUp],
    ["withdrawals", "Withdrawals", Bank],
  ] as const;
  const overview = view === "overview";
  const total = summary.qualified_count + summary.pending_count + (summary.blocked_count ?? 0);
  const segments = [
    ["Qualified", summary.qualified_count, "#2c6de6"],
    ["Pending", summary.pending_count, "#ffba39"],
    ["Not counted", summary.blocked_count ?? 0, "#94a4ba"],
  ] as const;
  const title = nav.find(([key]) => key === view)![1];
  const firstName = partner.full_name.trim().split(" ")[0];
  function navigate(key: typeof view) {
    setQuery("");
    setView(key);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function money(amount: number) {
    return hidden ? "••••••" : naira(amount);
  }
  const signOut = (
    <form action={partnerSignOut}>
      <button type="submit" className="flex items-center gap-3 text-sm font-bold" aria-label="Log out">
        <SignOut weight="bold" size={20} />
        <span className="hidden lg:inline">Log out</span>
      </button>
    </form>
  );
  return (
    <div className="hub-dash">
      <aside className="dash-side">
        <div className="hidden lg:block">
          <Brand isSubdomain={isSubdomain} />
        </div>
        <nav aria-label="Dashboard">
          {nav.map(([key, label, Icon]) => (
            <button key={key} aria-current={key === view ? "page" : undefined} onClick={() => navigate(key)}>
              {key === view && (
                <motion.span
                  className="dash-indicator"
                  layoutId="hub-page"
                  transition={{ duration: still ? 0 : 0.34, ease: [0.22, 0.84, 0.25, 1] }}
                />
              )}
              <Icon size={22} weight={key === view ? "fill" : "regular"} />
              {label}
            </button>
          ))}
        </nav>
        <div className="hidden lg:grid mt-auto gap-4">
          <button onClick={() => setFlyerOpen(true)} className="dash-promo">
            <ImageIcon weight="duotone" size={30} />
            <strong>Create a flyer</strong>
            <span>Get your own poster for print or WhatsApp.</span>
            <ArrowUpRight weight="bold" size={19} />
          </button>
          <a href="mailto:support@mail.solutiontee.com" className="flex items-center gap-3 px-3 py-2 text-sm">
            <Question size={20} />
            Get help
          </a>
          {signOut}
        </div>
      </aside>
      <div className="min-w-0">
        <header className="dash-head">
          <div className="lg:hidden">
            <Brand isSubdomain={isSubdomain} />
          </div>
          <div className="hidden lg:flex items-center gap-3 text-sm font-bold text-muted-foreground">
            Partner Hub <CaretRight /> <span className="text-foreground">{title}</span>
          </div>
          <div className="flex items-center gap-1 lg:gap-5">
            <ThemeToggle />
            <div className="lg:hidden">{signOut}</div>
            <div className="hidden lg:flex items-center gap-3 border-l pl-5">
              <span className="grid size-10 place-items-center rounded-full bg-info-soft font-bold text-on-info-soft">
                {firstName[0]}
              </span>
              <div className="max-w-56">
                <p className="truncate text-sm font-bold">{partner.full_name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {INDUSTRY_LABEL[partner.industry] ?? partner.industry}
                </p>
              </div>
            </div>
          </div>
        </header>
        <main className="dash-main">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="min-w-0 break-words">
              <h1 key={view} className="hub-enter">
                {overview ? `Welcome, ${firstName}` : title}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {partner.organization_name || partner.full_name} ·{" "}
                {INDUSTRY_LABEL[partner.industry] ?? partner.industry}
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

          <div key={view} className="dash-view" data-overview={overview}>
            {(overview || view === "withdrawals" || view === "ledger") && (
              <section className="dash-wallet">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Wallet size={22} weight="duotone" />
                  Available balance
                  <button
                    type="button"
                    onClick={() => setHidden(!hidden)}
                    className="p-2"
                    aria-label={hidden ? "Show wallet amounts" : "Hide wallet amounts"}
                  >
                    {hidden ? <EyeSlash size={19} /> : <Eye size={19} />}
                  </button>
                </div>
                <div className="dash-balance">
                  <strong>{money(summary.available_kobo)}</strong>
                  <button disabled={!canWithdraw} onClick={() => setWithdrawOpen(true)} className="hub-btn hub-gold">
                    {canWithdraw ? (
                      <>
                        <ArrowUpRight size={16} weight="bold" /> Withdraw to bank
                      </>
                    ) : (
                      <>
                        <LockSimple size={17} weight="bold" />
                        Withdraw
                      </>
                    )}
                  </button>
                </div>
                <div className="dash-limit">
                  <div>
                    <div className="hub-progress" style={{ transform: `scaleX(${progressPct / 100})` }} />
                  </div>
                  <p>
                    {!settings.enabled || partner.status !== "active"
                      ? "Withdrawals unavailable"
                      : summary.available_kobo < settings.min_withdrawal_kobo
                        ? `${money(settings.min_withdrawal_kobo - summary.available_kobo)} to reach the ${naira(settings.min_withdrawal_kobo)} minimum`
                        : !canWithdraw
                          ? "Daily limit reached"
                          : `${money(summary.remaining_daily_kobo)} left of your ${naira(settings.max_daily_withdrawal_kobo)} daily limit`}
                  </p>
                </div>
                <div className="dash-balances">
                  <div>
                    Total earned<strong>{money(summary.total_earned_kobo)}</strong>
                  </div>
                  <div>
                    Paid out<strong>{money(summary.total_withdrawn_kobo)}</strong>
                  </div>
                </div>
                {view === "withdrawals" && partner.bank_name && partner.account_number && (
                  <p className="mt-3 text-sm">
                    {partner.bank_name} · {partner.account_number}
                  </p>
                )}
              </section>
            )}
            {(overview || view === "students") && (
              <section className="hub-panel dash-code">
                <div className="flex items-center justify-between gap-2">
                  <h2>Your referral code</h2>
                  <PaperPlaneTilt size={26} weight="duotone" className="text-[var(--hub-blue)]" />
                </div>
                <div className="dash-ticket">
                  <strong>{partner.referral_code}</strong>
                  <button onClick={copyCode} aria-label={copied ? "Copied" : "Copy code"}>
                    {copied ? <Check size={22} weight="bold" /> : <Copy size={22} />}
                  </button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Earn <strong className="text-foreground">{naira(settings.per_student_kobo)}</strong> per qualified
                  student.{!!discountPct && <> Students get {discountPct}% off Premium.</>}
                </p>
                <div className="dash-share">
                  <button onClick={shareWhatsApp} className="hub-btn" aria-label="Share on WhatsApp">
                    <WhatsappLogo size={20} weight="fill" /> WhatsApp
                  </button>
                  <button onClick={() => setFlyerOpen(true)} className="hub-btn hub-outline">
                    <ImageIcon size={20} weight="duotone" /> Create flyer
                  </button>
                </div>
              </section>
            )}
            <div className="dash-stats">
              <section className="hub-panel">
                <h2>Student breakdown</h2>
                <div className="dash-breakdown">
                  <div className="dash-ring">
                    <svg aria-hidden viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="51" fill="none" stroke="var(--muted)" strokeWidth="12" />
                      {total > 0 &&
                        segments.map(([label, count, color], i) => {
                          const start = (segments.slice(0, i).reduce((n, x) => n + x[1], 0) / total) * 100;
                          return (
                            <circle
                              key={label}
                              cx="60"
                              cy="60"
                              r="51"
                              strokeWidth="12"
                              pathLength={100}
                              fill="none"
                              stroke={color}
                              strokeDasharray={`${(count / total) * 100} 100`}
                              strokeDashoffset={-start}
                            />
                          );
                        })}
                    </svg>
                    <strong>{total}</strong>
                    <span>Students</span>
                  </div>
                  <dl>
                    {segments.map(([label, count, color]) => (
                      <div key={label}>
                        <dt>
                          <i style={{ background: color }} />
                          {label}
                        </dt>
                        <dd>{count}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <p className="border-t pt-4 text-[13px] leading-relaxed text-muted-foreground">{qualifyMeta.detail}</p>
              </section>
              {bonus.enabled && bonus.value > 0 && (
                <section className="hub-panel dash-bonus">
                  <div className="flex items-center gap-2">
                    <Gift size={23} weight="duotone" />
                    <h2>Premium bonuses</h2>
                  </div>
                  <strong className="mt-2 block text-2xl">{money(summary.premium_earned_kobo)}</strong>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {summary.premium_students_count} upgrades ·{" "}
                    {bonus.mode === "fixed" ? naira(bonus.value) : `${bonus.value}%`} per eligible payment
                  </p>
                </section>
              )}
            </div>
            <section className="hub-panel dash-list">
              <div className="flex items-center justify-between gap-2 border-b px-5 py-5 sm:px-6">
                <h2>
                  {overview
                    ? "Recent students"
                    : tab === "ledger"
                      ? "Earnings ledger"
                      : tab === "withdrawals"
                        ? "Withdrawal history"
                        : "Referred students"}
                </h2>
                {overview && (
                  <button
                    onClick={() => navigate("students")}
                    className="flex items-center gap-2 text-sm font-bold text-[var(--hub-blue)]"
                  >
                    View all <ArrowUpRight weight="bold" />
                  </button>
                )}
              </div>
              <div className="p-4 sm:p-6">
                {!overview && tab === "students" && referrals.length > 0 && (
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
                        Share <strong className="font-mono text-foreground">{partner.referral_code}</strong> on WhatsApp
                        or print your flyer for your classroom or centre.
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
                        <div
                          key={w.id}
                          className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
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
          </div>
          <a
            href="mailto:support@mail.solutiontee.com"
            className="flex items-center justify-center gap-2 p-3 text-sm font-bold text-[var(--hub-blue)] lg:hidden"
          >
            <Question size={19} />
            Get help
          </a>
        </main>
      </div>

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
