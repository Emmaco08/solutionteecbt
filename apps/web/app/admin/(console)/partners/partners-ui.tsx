"use client";
import { motion, useReducedMotion } from "motion/react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowSquareOut,
  Bank,
  CheckCircle,
  Coins,
  Eye,
  Handshake,
  Layout,
  MagnifyingGlass,
  SealCheck,
  SlidersHorizontal,
  UsersThree,
  WarningCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { EmptyState, naira, PageHeader, Panel, Pill, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  HEARD_LABEL,
  INDUSTRY_LABEL,
  PAYOUT_MODE_LABEL,
  QUALIFY_LABEL,
  type PayoutMode,
  type QualifyRule,
} from "@/lib/partner-shared";
import {
  adjustPartnerBalance,
  fetchPartnerDetail,
  markPartnerWithdrawalPaidManual,
  paystackPartnerPayout,
  rejectPartnerWithdrawal,
  savePartnerSettings,
  updatePartnerAccount,
} from "./actions";

export type AdminPartnerOverview = {
  settings: {
    enabled: boolean;
    require_approval: boolean;
    show_rates_public: boolean;
    per_student_kobo: number;
    qualify_on: QualifyRule;
    min_withdrawal_kobo: number;
    max_daily_withdrawal_kobo: number;
    payout_mode: PayoutMode;
    premium_commission: { enabled: boolean; mode: "fixed" | "percent"; value: number; scope: "first_only" | "every_payment" };
    student_discount: { enabled: boolean; pct: number; scope: "first_only" | "every_payment" };
  };
  paystack_payouts_flag: boolean;
  kpis: {
    total_partners: number;
    active_partners: number;
    pending_approval: number;
    qualified_students: number;
    pending_students: number;
    total_earned_kobo: number;
    total_paid_kobo: number;
    pending_withdrawals_count: number;
    pending_withdrawals_kobo: number;
  };
  partners: Array<{
    user_id: string;
    full_name: string;
    email: string;
    organization_name: string | null;
    industry: string;
    industry_other: string | null;
    heard_from: string;
    heard_from_other: string | null;
    phone: string | null;
    referral_code: string;
    status: "pending_approval" | "active" | "paused" | "banned";
    trusted_centre: boolean;
    paused_reason: string | null;
    bank_name: string | null;
    account_name: string | null;
    account_masked: string | null;
    created_at: string;
    available_kobo: number;
    earned_kobo: number;
    qualified_count: number;
    pending_count: number;
    premium_count: number;
  }>;
  withdrawals: Array<{
    id: string;
    partner_id: string;
    partner_name: string;
    partner_email: string;
    referral_code: string;
    amount_kobo: number;
    status: "pending" | "processing" | "paid" | "failed" | "rejected";
    payout_mode: PayoutMode;
    bank_code: string;
    bank_name: string;
    account_number: string;
    account_name: string;
    payout_ref: string | null;
    transfer_code: string | null;
    admin_note: string | null;
    fail_reason: string | null;
    created_at: string;
    paid_at: string | null;
  }>;
  by_industry: Array<{ industry: string; partners: number; qualified_students: number }>;
  by_heard_from: Array<{ heard_from: string; partners: number; qualified_students: number }>;
  recent_ledger: Array<{
    id: string;
    partner_id: string;
    partner_name: string;
    referral_code: string;
    kind: string;
    amount_kobo: number;
    note: string;
    created_at: string;
  }>;
};

type AdminTab = "withdrawals" | "partners" | "settings" | "attribution";

const SELECT_CLS =
  "h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20";

export function AdminPartnersUI({ data }: { data: AdminPartnerOverview }) {
  const router = useRouter();
  const still = useReducedMotion();
  const [manual, setManual] = useState<AdminPartnerOverview["withdrawals"][number] | null>(null);
  const [tab, setTab] = useState<AdminTab>("withdrawals");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState("all");
  const [heardFilter, setHeardFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [wdFilter, setWdFilter] = useState<"all" | "pending" | "processing" | "paid" | "failed">("all");

  // Partner detail drawer state
  const [selectedPartner, setSelectedPartner] = useState<AdminPartnerOverview["partners"][number] | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<{
    referrals: Array<{ id: string; full_name: string | null; email: string | null; status: string; reason: string | null; signup_reward_kobo: number; created_at: string }>;
    ledger: Array<{ id: string; kind: string; amount_kobo: number; note: string; created_at: string }>;
  } | null>(null);
  const [adjNaira, setAdjNaira] = useState("");
  const [adjNote, setAdjNote] = useState("");

  // Settings form state
  const s = data.settings;
  const [enabled, setEnabled] = useState(s.enabled);
  const [requireApproval, setRequireApproval] = useState(s.require_approval);
  const [showRatesPublic, setShowRatesPublic] = useState(s.show_rates_public);
  const [perStudentNaira, setPerStudentNaira] = useState(String(Math.round(s.per_student_kobo / 100)));
  const [qualifyOn, setQualifyOn] = useState<QualifyRule>(s.qualify_on);
  const [minWdNaira, setMinWdNaira] = useState(String(Math.round(s.min_withdrawal_kobo / 100)));
  const [maxDayNaira, setMaxDayNaira] = useState(String(Math.round(s.max_daily_withdrawal_kobo / 100)));
  const [payoutMode, setPayoutMode] = useState<PayoutMode>(s.payout_mode);
  const [premEnabled, setPremEnabled] = useState(s.premium_commission.enabled);
  const [premMode, setPremMode] = useState<"fixed" | "percent">(s.premium_commission.mode);
  const [premValue, setPremValue] = useState(
    String(s.premium_commission.mode === "fixed" ? Math.round(s.premium_commission.value / 100) : s.premium_commission.value),
  );
  const [premScope, setPremScope] = useState<"first_only" | "every_payment">(s.premium_commission.scope);
  const [discEnabled, setDiscEnabled] = useState(s.student_discount.enabled);
  const [discPct, setDiscPct] = useState(String(s.student_discount.pct));
  const [discScope, setDiscScope] = useState<"first_only" | "every_payment">(s.student_discount.scope);
  const [savingSettings, setSavingSettings] = useState(false);

  const filteredPartners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.partners.filter((p) => {
      if (industryFilter !== "all" && p.industry !== industryFilter) return false;
      if (heardFilter !== "all" && p.heard_from !== heardFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.referral_code.toLowerCase().includes(q) ||
        (p.organization_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [data.partners, search, industryFilter, heardFilter, statusFilter]);

  const filteredWithdrawals = useMemo(() => {
    if (wdFilter === "all") return data.withdrawals;
    if (wdFilter === "failed") return data.withdrawals.filter((w) => w.status === "failed" || w.status === "rejected");
    return data.withdrawals.filter((w) => w.status === wdFilter);
  }, [data.withdrawals, wdFilter]);

  async function openDetail(partner: AdminPartnerOverview["partners"][number]) {
    setSelectedPartner(partner);
    setDetailData(null);
    setAdjNaira("");
    setAdjNote("");
    setDetailLoading(true);
    const res = await fetchPartnerDetail(partner.user_id);
    setDetailLoading(false);
    if (res.ok && res.data) setDetailData(res.data);
    else if (!res.ok) toast.error(res.error);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    const res = await savePartnerSettings({
      enabled,
      require_approval: requireApproval,
      show_rates_public: showRatesPublic,
      per_student_naira: Number(perStudentNaira),
      qualify_on: qualifyOn,
      min_withdrawal_naira: Number(minWdNaira),
      max_daily_withdrawal_naira: Number(maxDayNaira),
      payout_mode: payoutMode,
      prem_enabled: premEnabled,
      prem_mode: premMode,
      prem_value: Number(premValue),
      prem_scope: premScope,
      disc_enabled: discEnabled,
      disc_pct: Number(discPct),
      disc_scope: discScope,
    });
    setSavingSettings(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(res.message ?? "Saved!");
    router.refresh();
  }

  async function handlePartnerPatch(
    partnerId: string,
    patch: { status?: "pending_approval" | "active" | "paused" | "banned"; trusted_centre?: boolean; paused_reason?: string },
  ) {
    setBusyId(partnerId);
    const res = await updatePartnerAccount(partnerId, patch);
    setBusyId(null);
    if (!res.ok) toast.error(res.error);
    else {
      toast.success(res.message ?? "Updated.");
      setSelectedPartner((prev) => (prev && prev.user_id === partnerId ? { ...prev, ...patch } : prev));
      router.refresh();
    }
  }

  async function handleManualPaid(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!manual || busyId) return;
    const wId = manual.id;
    const note = String(new FormData(e.currentTarget).get("reference") ?? "");
    setBusyId(wId);
    const res = await markPartnerWithdrawalPaidManual(wId, note);
    setBusyId(null);
    if (!res.ok) toast.error(res.error);
    else {
      setManual(null);
      toast.success(res.message ?? "Marked paid.");
      router.refresh();
    }
  }

  async function handleReject(wId: string) {
    const reason = window.prompt("Reason for rejecting this withdrawal (funds will be returned to partner balance):");
    if (!reason || reason.trim().length < 3) return;
    setBusyId(wId);
    const res = await rejectPartnerWithdrawal(wId, reason.trim());
    setBusyId(null);
    if (!res.ok) toast.error(res.error);
    else {
      toast.success(res.message ?? "Rejected and refunded.");
      router.refresh();
    }
  }

  async function handlePaystack(wId: string, step: "check" | "send" | "verify") {
    if (step === "send" && !window.confirm("Send this payout immediately via Paystack Transfer?")) return;
    setBusyId(wId);
    const res = await paystackPartnerPayout(wId, step);
    setBusyId(null);
    if (!res.ok) toast.error(res.error);
    else {
      toast.success(res.message ?? "Done.");
      router.refresh();
    }
  }

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPartner) return;
    const amt = Number(adjNaira);
    if (!Number.isInteger(amt) || amt === 0) {
      toast.error("Enter a positive or negative whole naira amount (e.g. 500 or -500).");
      return;
    }
    setBusyId(selectedPartner.user_id);
    const res = await adjustPartnerBalance(selectedPartner.user_id, amt, adjNote);
    setBusyId(null);
    if (!res.ok) toast.error(res.error);
    else {
      toast.success(res.message ?? "Adjusted.");
      setAdjNaira("");
      setAdjNote("");
      router.refresh();
      openDetail(selectedPartner);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Partnering Hub"
        description="Review partner accounts, manage payouts and set referral rewards."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/partners/cms"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-95"
            >
              <Layout size={16} weight="bold" />
              Landing Page CMS
            </Link>
            <a
              href="https://partnerhub.solutiontee.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border bg-card px-4 text-sm font-bold hover:bg-muted"
            >
              View partner site
              <ArrowSquareOut size={16} weight="bold" />
            </a>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          {icon:Handshake, title:"Partners", value:data.kpis.total_partners, note:`${data.kpis.active_partners} active · ${data.kpis.pending_approval} awaiting approval`, color:"bg-info-soft text-on-info-soft"},
          {icon:UsersThree, title:"Qualified students", value:data.kpis.qualified_students, note:`${data.kpis.pending_students} pending qualification`, color:"bg-success-soft text-success"},
          {icon:Bank, title:"Awaiting payout", value:naira(data.kpis.pending_withdrawals_kobo), note:`${data.kpis.pending_withdrawals_count} in queue`, color:"bg-gold-soft text-on-gold-soft"},
          {icon:Coins, title:"Paid out", value:naira(data.kpis.total_paid_kobo), note:`${naira(data.kpis.total_earned_kobo)} earned overall`, color:"bg-violet-100 text-violet-700"},
        ].map(({title,value,note,icon:Icon,color},i)=>
          <div key={title} style={{animationDelay:`${50*i}ms`}}
            className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 fill-mode-backwards duration-300 min-w-0 rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-muted-foreground">
              <span className={`grid size-9 place-items-center rounded-xl ${color}`}><Icon size={21} weight="duotone"/></span>
              {title}
            </div>
            <p className="mt-3 text-xl font-bold tracking-tight break-all tabular-nums sm:text-2xl">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{note}</p>
          </div>)}
      </div>
      <div role="group" aria-label="Partner administration" className="grid grid-cols-2 gap-1 rounded-2xl border bg-muted p-1 sm:grid-cols-4">
        {([
          ["withdrawals", "Withdrawals"],
          ["partners", "Partners"],
          ["settings", "Settings"],
          ["attribution", "Reports & ledger"],
        ] as [AdminTab, string][]).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab===key} onClick={() => setTab(key)}
            className="relative isolate min-h-11 rounded-xl px-2 py-2 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground aria-pressed:text-foreground">
            {tab===key && <motion.span layoutId="admin-partner-view" transition={{duration:still?0:.25}} className="absolute inset-0 -z-10 rounded-xl bg-card shadow-sm"/>}
            {label}
          </button>
        ))}
      </div>
      <div key={tab} className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 duration-300">
      {/* TAB 1: WITHDRAWALS */}
      {tab === "withdrawals" ? (
        <Panel
          className="[&>div:first-child]:flex-wrap" title="Withdrawal requests"
          actions={
            <div className="flex flex-wrap gap-1.5">
              {(["all", "pending", "processing", "paid", "failed"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={wdFilter===f} onClick={() => setWdFilter(f)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold capitalize transition-colors ${
                    wdFilter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          }
        >
          {!data.paystack_payouts_flag && data.settings.payout_mode !== "manual" ? (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning-soft p-3.5 text-xs text-on-warning-soft">
              <WarningCircle size={17} weight="fill" className="mt-0.5 shrink-0" />
              <span>
                Global flag <strong>paystack_payouts</strong> is currently OFF in Flags & settings. Until you turn it ON (after Paystack business registration & turning off Transfer OTP), pay manually and click <strong>Mark paid</strong>.
              </span>
            </div>
          ) : null}

          {filteredWithdrawals.length === 0 ? (
            <EmptyState icon={<Bank />} title="No withdrawals in this view">
              Partner withdrawal requests will appear here once partners reach the minimum threshold ({naira(data.settings.min_withdrawal_kobo)}).
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="pb-3 pr-3">Partner</th>
                    <th className="pb-3 pr-3">Bank Account</th>
                    <th className="pb-3 pr-3">Amount</th>
                    <th className="pb-3 pr-3">Status</th>
                    <th className="pb-3 pr-3">Requested</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredWithdrawals.map((w) => (
                    <tr key={w.id}>
                      <td className="py-3.5 pr-3">
                        <p className="font-bold">{w.partner_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {w.partner_email} · <span className="font-mono">{w.referral_code}</span>
                        </p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-semibold">{w.account_name}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {w.bank_name} · {w.account_number}
                        </p>
                      </td>
                      <td className="py-3.5 pr-3 font-bold tabular-nums">{naira(w.amount_kobo)}</td>
                      <td className="py-3.5 pr-3">
                        <Pill
                          tone={
                            w.status === "paid"
                              ? "ok"
                              : w.status === "failed" || w.status === "rejected"
                                ? "error"
                                : w.status === "processing"
                                  ? "info"
                                  : "warn"
                          }
                        >
                          {w.status}
                        </Pill>
                        {w.fail_reason || w.admin_note ? (
                          <p className="mt-1 max-w-xs text-xs text-muted-foreground">{w.fail_reason || w.admin_note}</p>
                        ) : null}
                      </td>
                      <td className="py-3.5 pr-3 text-xs text-muted-foreground">{when(w.created_at)}</td>
                      <td className="py-3.5 text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {w.status === "pending" ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === w.id}
                                onClick={() => handlePaystack(w.id, "check")}
                              >
                                Check bank
                              </Button>
                              {data.paystack_payouts_flag ? (
                                <Button size="sm" disabled={busyId === w.id} onClick={() => handlePaystack(w.id, "send")}>
                                  Pay via Paystack
                                </Button>
                              ) : null}
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={busyId === w.id}
                                onClick={() => setManual(w)}
                              >
                                Mark paid
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={busyId === w.id}
                                onClick={() => handleReject(w.id)}
                              >
                                Reject
                              </Button>
                            </>
                          ) : w.status === "processing" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === w.id}
                              onClick={() => handlePaystack(w.id, "verify")}
                            >
                              Verify Paystack status
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">{w.paid_at ? when(w.paid_at) : "—"}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : null}

      {/* TAB 2: PARTNERS DIRECTORY */}
      {tab === "partners" ? (
        <Panel title="Partners Directory">
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <MagnifyingGlass size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, code…"
                className="pl-9"
              />
            </div>
            <select aria-label="Industry" value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)} className={SELECT_CLS}>
              <option value="all">All industries</option>
              {Object.entries(INDUSTRY_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select aria-label="Source" value={heardFilter} onChange={(e) => setHeardFilter(e.target.value)} className={SELECT_CLS}>
              <option value="all">All sources (heard from)</option>
              {Object.entries(HEARD_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select aria-label="Account status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={SELECT_CLS}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="pending_approval">Pending approval</option>
              <option value="paused">Paused</option>
              <option value="banned">Banned</option>
            </select>
          </div>

          {filteredPartners.length === 0 ? (
            <EmptyState icon={<Handshake />} title="No matching partners">
              Share partnerhub.solutiontee.com in your letters and registered partners will appear right here.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="pb-3 pr-3">Partner</th>
                    <th className="pb-3 pr-3">Code</th>
                    <th className="pb-3 pr-3">Industry / Heard from</th>
                    <th className="pb-3 pr-3">Students</th>
                    <th className="pb-3 pr-3">Balance / Earned</th>
                    <th className="pb-3 pr-3">Trusted Centre</th>
                    <th className="pb-3 pr-3">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredPartners.map((p) => (
                    <tr key={p.user_id}>
                      <td className="py-3.5 pr-3">
                        <p className="font-bold">{p.organization_name || p.full_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.organization_name ? `${p.full_name} · ` : ""}
                          {p.email}
                          {p.phone ? ` · ${p.phone}` : ""}
                        </p>
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-xs font-bold">{p.referral_code}</td>
                      <td className="py-3.5 pr-3 text-xs">
                        <p className="font-semibold">{INDUSTRY_LABEL[p.industry] ?? p.industry}</p>
                        <p className="text-muted-foreground">{HEARD_LABEL[p.heard_from] ?? p.heard_from}</p>
                      </td>
                      <td className="py-3.5 pr-3 text-xs tabular-nums">
                        <p className="font-bold">{p.qualified_count} qualified</p>
                        <p className="text-muted-foreground">
                          {p.pending_count} pending{p.premium_count > 0 ? ` · ${p.premium_count} Premium` : ""}
                        </p>
                      </td>
                      <td className="py-3.5 pr-3 text-xs tabular-nums">
                        <p className="font-bold">{naira(p.available_kobo)} avail.</p>
                        <p className="text-muted-foreground">{naira(p.earned_kobo)} total</p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={p.trusted_centre}
                            disabled={busyId === p.user_id}
                            onCheckedChange={(checked) => handlePartnerPatch(p.user_id, { trusted_centre: checked })}
                            aria-label={`Trusted centre for ${p.full_name}`}
                          />
                          {p.trusted_centre ? <SealCheck size={16} weight="fill" className="text-success" /> : null}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <Pill
                          tone={
                            p.status === "active"
                              ? "ok"
                              : p.status === "pending_approval"
                                ? "gold"
                                : p.status === "paused"
                                  ? "warn"
                                  : "error"
                          }
                        >
                          {p.status.replace("_", " ")}
                        </Pill>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => openDetail(p)}>
                            <Eye size={15} /> View
                          </Button>
                          {p.status === "pending_approval" || p.status === "paused" ? (
                            <Button
                              size="sm"
                              disabled={busyId === p.user_id}
                              onClick={() => handlePartnerPatch(p.user_id, { status: "active", paused_reason: "" })}
                            >
                              Activate
                            </Button>
                          ) : p.status === "active" ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busyId === p.user_id}
                              onClick={() => handlePartnerPatch(p.user_id, { status: "paused" })}
                            >
                              Pause
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : null}

      {/* TAB 3: SETTINGS & MINI-FEATURES */}
      {tab === "settings" ? (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Core Program & Rewards */}
            <Panel title="Core Partnering Hub Rules">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold">Partnering Hub Active</p>
                    <p className="text-xs text-muted-foreground">Turns sign-ups, code tracking, and withdrawals on or off.</p>
                  </div>
                  <Switch checked={enabled} onCheckedChange={setEnabled} />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold">Require Admin Approval for New Partners</p>
                    <p className="text-xs text-muted-foreground">Off = instant referral code on sign-up. On = wait for Admin activation.</p>
                  </div>
                  <Switch checked={requireApproval} onCheckedChange={setRequireApproval} />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold">Show Live Naira Rates on Landing Page</p>
                    <p className="text-xs text-muted-foreground">Displays your per-student rate & earnings calculator on partnerhub.solutiontee.com.</p>
                  </div>
                  <Switch checked={showRatesPublic} onCheckedChange={setShowRatesPublic} />
                </div>

                <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold">Amount per qualified student (₦)</label>
                    <Input
                      type="number"
                      min={0}
                      max={100000}
                      value={perStudentNaira}
                      onChange={(e) => setPerStudentNaira(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold">When does a student qualify?</label>
                    <select
                      value={qualifyOn}
                      onChange={(e) => setQualifyOn(e.target.value as QualifyRule)}
                      className={SELECT_CLS}
                    >
                      {(Object.entries(QUALIFY_LABEL) as [QualifyRule, (typeof QUALIFY_LABEL)[QualifyRule]][]).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{QUALIFY_LABEL[qualifyOn].detail}</p>
              </div>
            </Panel>

            {/* Withdrawals & Payouts */}
            <Panel title="Withdrawal Limits & Payout Mode">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold">Minimum withdrawal (₦)</label>
                    <Input
                      type="number"
                      min={100}
                      max={5000000}
                      value={minWdNaira}
                      onChange={(e) => setMinWdNaira(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold">Maximum withdrawal per day (₦)</label>
                    <Input
                      type="number"
                      min={100}
                      max={10000000}
                      value={maxDayNaira}
                      onChange={(e) => setMaxDayNaira(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2 border-t pt-4">
                  <p className="text-xs font-bold">How should partner withdrawals be paid?</p>
                  {(Object.entries(PAYOUT_MODE_LABEL) as [PayoutMode, { title: string; detail: string }][]).map(([k, meta]) => (
                    <label
                      key={k}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                        payoutMode === k ? "border-secondary bg-info-soft/40" : "border-border hover:bg-muted/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payout_mode"
                        checked={payoutMode === k}
                        onChange={() => setPayoutMode(k)}
                        className="mt-1"
                      />
                      <div>
                        <p className="text-sm font-bold">{meta.title}</p>
                        <p className="text-xs text-muted-foreground">{meta.detail}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </Panel>

            {/* Mini-Feature 1: Premium Commission */}
            <Panel
              title="Premium referral commission"
              actions={<Switch checked={premEnabled} onCheckedChange={setPremEnabled} aria-label="Toggle Premium student referral" />}
            >
              <p className="text-xs text-muted-foreground">
                When a student invited by a partner upgrades to Premium (Paystack or Google Play), reward the partner with a fixed naira bonus or a percentage of the plan price.
              </p>
              <div className={`mt-4 grid gap-4 sm:grid-cols-3 ${!premEnabled ? "opacity-50" : ""}`}>
                <div>
                  <label className="mb-1.5 block text-xs font-bold">Reward type</label>
                  <select
                    value={premMode}
                    disabled={!premEnabled}
                    onChange={(e) => setPremMode(e.target.value as "fixed" | "percent")}
                    className={SELECT_CLS}
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed amount (₦)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    {premMode === "percent" ? "Commission (%)" : "Bonus amount (₦)"}
                  </label>
                  <Input
                    type="number"
                    disabled={!premEnabled}
                    min={premMode === "percent" ? 1 : 0}
                    max={premMode === "percent" ? 80 : 100000}
                    value={premValue}
                    onChange={(e) => setPremValue(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold">Applies to</label>
                  <select
                    value={premScope}
                    disabled={!premEnabled}
                    onChange={(e) => setPremScope(e.target.value as "first_only" | "every_payment")}
                    className={SELECT_CLS}
                  >
                    <option value="first_only">First Premium purchase only</option>
                    <option value="every_payment">Every Premium renewal</option>
                  </select>
                </div>
              </div>
            </Panel>

            {/* Mini-Feature 2: Student Discount */}
            <Panel
              title="Referred student discount"
              actions={<Switch checked={discEnabled} onCheckedChange={setDiscEnabled} aria-label="Toggle student referral discount" />}
            >
              <p className="text-xs text-muted-foreground">
                Automatically give students who registered with a partner&apos;s referral code a percentage discount when paying for Premium via Paystack (web & direct APK).
              </p>
              <div className={`mt-4 grid gap-4 sm:grid-cols-2 ${!discEnabled ? "opacity-50" : ""}`}>
                <div>
                  <label className="mb-1.5 block text-xs font-bold">Student discount (%)</label>
                  <Input
                    type="number"
                    disabled={!discEnabled}
                    min={1}
                    max={80}
                    value={discPct}
                    onChange={(e) => setDiscPct(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold">Applies to</label>
                  <select
                    value={discScope}
                    disabled={!discEnabled}
                    onChange={(e) => setDiscScope(e.target.value as "first_only" | "every_payment")}
                    className={SELECT_CLS}
                  >
                    <option value="first_only">First Premium purchase only</option>
                    <option value="every_payment">Every Premium renewal</option>
                  </select>
                </div>
              </div>
            </Panel>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={savingSettings}>
              <SlidersHorizontal size={17} weight="bold" />
              {savingSettings ? "Saving…" : "Save Partnering Hub Settings"}
            </Button>
          </div>
        </form>
      ) : null}

      {/* TAB 4: ATTRIBUTION & LEDGER */}
      {tab === "attribution" ? (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Partners by Industry">
              {data.by_industry.length === 0 ? (
                <p className="text-sm text-muted-foreground">No partner data yet.</p>
              ) : (
                <div className="divide-y text-sm">
                  {data.by_industry.map((r) => (
                    <div key={r.industry} className="flex items-center justify-between py-2.5">
                      <span className="font-semibold">{INDUSTRY_LABEL[r.industry] ?? r.industry}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        <strong className="text-foreground">{r.partners}</strong> partners ·{" "}
                        <strong className="text-foreground">{r.qualified_students}</strong> qualified students
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>

            <Panel title="How Partners Heard About SolutionTee">
              {data.by_heard_from.length === 0 ? (
                <p className="text-sm text-muted-foreground">No attribution data yet.</p>
              ) : (
                <div className="divide-y text-sm">
                  {data.by_heard_from.map((r) => (
                    <div key={r.heard_from} className="flex items-center justify-between py-2.5">
                      <span className="font-semibold">{HEARD_LABEL[r.heard_from] ?? r.heard_from}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        <strong className="text-foreground">{r.partners}</strong> partners ·{" "}
                        <strong className="text-foreground">{r.qualified_students}</strong> qualified students
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <Panel title="Recent Ledger Entries (Audit Trail)">
            {data.recent_ledger.length === 0 ? (
              <p className="text-sm text-muted-foreground">No ledger entries yet.</p>
            ) : (
              <div className="divide-y text-sm">
                {data.recent_ledger.map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <p className="font-semibold">
                        {l.partner_name} <span className="font-mono text-xs text-muted-foreground">({l.referral_code})</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {l.note} · {when(l.created_at)}
                      </p>
                    </div>
                    <span className={`font-bold tabular-nums ${l.amount_kobo >= 0 ? "text-success" : "text-foreground"}`}>
                      {l.amount_kobo >= 0 ? `+${naira(l.amount_kobo)}` : `-${naira(Math.abs(l.amount_kobo))}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      </div>
      <Dialog open={manual!==null} onOpenChange={next=>{if(!next && !busyId)setManual(null);}}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>Confirm manual payment</DialogTitle>
          <DialogDescription>
            Only mark this paid if you have already transferred {manual && naira(manual.amount_kobo)} to {manual?.partner_name} at {manual?.bank_name}. This will notify the partner.
          </DialogDescription>
          <form className="space-y-4" onSubmit={handleManualPaid}>
            <label className="block text-sm font-bold">Transfer reference or note (optional)
              <Input className="mt-2" name="reference"/>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={!!busyId} onClick={()=>setManual(null)}>Cancel</Button>
              <Button type="submit" disabled={!!busyId}>{busyId?"Saving…":"Confirm payment"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Sheet open={!!selectedPartner} onOpenChange={next=>{if(!next)setSelectedPartner(null);}}>
        <SheetContent className="w-full! sm:max-w-xl!">
          {selectedPartner && <>
            <div className="min-w-0 border-b p-6 pr-14 break-words">
              <SheetTitle className="text-xl font-bold">{selectedPartner.organization_name || selectedPartner.full_name}</SheetTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {selectedPartner.email} · <span className="font-mono font-bold">{selectedPartner.referral_code}</span>
              </p>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={selectedPartner.status === "active" ? "default" : "outline"}
                  onClick={() => handlePartnerPatch(selectedPartner.user_id, { status: "active", paused_reason: "" })}
                >
                  <CheckCircle size={15} /> Active
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handlePartnerPatch(selectedPartner.user_id, { status: "paused" })}
                >
                  Pause
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    const r = window.prompt("Ban reason:");
                    if (r) handlePartnerPatch(selectedPartner.user_id, { status: "banned", paused_reason: r });
                  }}
                >
                  Ban
                </Button>
              </div>

              {/* Manual balance adjustment */}
              <form onSubmit={handleAdjust} className="space-y-3 rounded-2xl border bg-muted/30 p-4">
                <p className="text-xs font-bold">Manual Balance Adjustment (logged to audit log)</p>
                <div className="grid gap-2 sm:grid-cols-[140px_1fr]">
                  <Input
                    type="number"
                    placeholder="e.g. 500 or -500"
                    value={adjNaira}
                    onChange={(e) => setAdjNaira(e.target.value)}
                  />
                  <Input
                    type="text"
                    placeholder="Reason (required)"
                    value={adjNote}
                    onChange={(e) => setAdjNote(e.target.value)}
                  />
                </div>
                <Button type="submit" size="sm" disabled={busyId === selectedPartner.user_id}>
                  Post Adjustment (₦)
                </Button>
              </form>

              {detailLoading ? (
                <p className="text-sm text-muted-foreground">Loading partner students & ledger…</p>
              ) : detailData ? (
                <>
                  <div>
                    <h4 className="mb-2 text-sm font-bold">Referred Students ({detailData.referrals.length})</h4>
                    {detailData.referrals.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No referred students yet.</p>
                    ) : (
                      <div className="divide-y rounded-xl border">
                        {detailData.referrals.map((r) => (
                          <div key={r.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                            <div>
                              <p className="font-bold">{r.full_name || "Unnamed student"}</p>
                              <p className="text-muted-foreground">{r.email || "—"}</p>
                              {r.reason ? <p className="text-warning">{r.reason}</p> : null}
                            </div>
                            <div className="text-right">
                              <Pill tone={r.status === "qualified" ? "ok" : r.status === "blocked" ? "error" : "warn"}>
                                {r.status}
                              </Pill>
                              <p className="mt-1 font-bold tabular-nums">{naira(r.signup_reward_kobo)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="mb-2 text-sm font-bold">Ledger ({detailData.ledger.length})</h4>
                    <div className="divide-y rounded-xl border">
                      {detailData.ledger.map((l) => (
                        <div key={l.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                          <div>
                            <p className="font-semibold">{l.note}</p>
                            <p className="text-muted-foreground">{when(l.created_at)}</p>
                          </div>
                          <span className="font-bold tabular-nums">
                            {l.amount_kobo >= 0 ? `+${naira(l.amount_kobo)}` : `-${naira(Math.abs(l.amount_kobo))}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </>}
        </SheetContent>
      </Sheet>
    </div>
  );
}
