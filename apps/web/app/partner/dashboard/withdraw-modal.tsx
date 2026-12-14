"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle, MagnifyingGlass, WarningCircle } from "@phosphor-icons/react";
import { PartnerDialog } from "./partner-dialog";
import { toast } from "sonner";
import { naira } from "@/lib/money";
import type { PayoutMode } from "@/lib/partner-shared";
import { fetchNigerianBanks, requestPartnerWithdrawal, verifyPartnerBankAccount } from "../actions";

const INPUT_CLS = "hub-input";

type WithdrawModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  availableKobo: number;
  minKobo: number;
  remainingDailyKobo: number;
  maxDailyKobo: number;
  payoutMode: PayoutMode;
  savedBank: { code: string | null; name: string | null; accountNumber: string | null; accountName: string | null };
};

export function WithdrawModal(props: WithdrawModalProps) {
  const [busy, setBusy] = useState(false);
  return (
    <PartnerDialog
      open={props.open}
      onClose={props.onClose}
      title="Withdraw to bank"
      busy={busy}
      description={
        props.payoutMode === "paystack_auto"
          ? "Automatic bank transfer via Paystack."
          : "Our team will review your transfer request."
      }
    >
      <WithdrawModalInner {...props} submitting={busy} setSubmitting={setBusy} />
    </PartnerDialog>
  );
}

function WithdrawModalInner({
  onClose,
  onSuccess,
  availableKobo,
  minKobo,
  remainingDailyKobo,
  maxDailyKobo,
  submitting,
  setSubmitting,
  savedBank,
}: WithdrawModalProps & { submitting: boolean; setSubmitting: (value: boolean) => void }) {
  const maxAllowedKobo = Math.min(availableKobo, remainingDailyKobo);
  const minNaira = Math.ceil(minKobo / 100);
  const maxNaira = Math.floor(maxAllowedKobo / 100);

  const [banks, setBanks] = useState<{ name: string; code: string }[]>([]);
  const [bankLoaded, setBankLoaded] = useState(false);
  const [bankQuery, setBankQuery] = useState("");
  const [bankCode, setBankCode] = useState(savedBank.code ?? "");
  const [bankName, setBankName] = useState(savedBank.name ?? "");
  const [acctNum, setAcctNum] = useState(savedBank.accountNumber ?? "");
  const [acctName, setAcctName] = useState(savedBank.accountName ?? "");
  const [verified, setVerified] = useState(Boolean(savedBank.code && savedBank.accountNumber && savedBank.accountName));
  const [resolving, setResolving] = useState(false);
  const [amountNaira, setAmountNaira] = useState(String(maxNaira >= minNaira ? maxNaira : minNaira));
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchNigerianBanks()
      .then((res) => {
        if (!active) return;
        if (res.ok && res.data) setBanks(res.data);
        if (!res.ok) setError(res.error);
      })
      .catch(() => {
        if (active) setError("Could not load banks. Close and try again.");
      })
      .finally(() => {
        if (active) setBankLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const bankLoading = !bankLoaded;

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return banks;
    return banks.filter((b) => b.name.toLowerCase().includes(q));
  }, [banks, bankQuery]);

  async function handleVerifyBank() {
    setError("");
    const clean = acctNum.replace(/\D/g, "");
    if (!bankCode || clean.length !== 10) {
      setError("Select your Nigerian bank and enter a valid 10-digit account number.");
      return;
    }
    setResolving(true);
    const res = await verifyPartnerBankAccount(bankCode, clean).catch(() => ({
      ok: false as const,
      error: "Could not verify your account. Try again.",
    }));
    setResolving(false);
    if (!res.ok || !res.data?.account_name) {
      setVerified(false);
      setAcctName("");
      setError(res.ok ? "Account could not be verified." : res.error);
      return;
    }
    setAcctName(res.data.account_name);
    setVerified(true);
    toast.success(`Verified: ${res.data.account_name}`);
  }

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amt = Number(amountNaira);
    if (!Number.isInteger(amt) || amt < minNaira) {
      setError(`Minimum withdrawal is ${naira(minKobo)}.`);
      return;
    }
    if (amt > maxNaira) {
      setError(`Maximum you can withdraw right now is ${naira(maxAllowedKobo)}.`);
      return;
    }
    if (!verified || !acctName || !bankCode || !bankName) {
      setError("Verify your bank account name first.");
      return;
    }

    setSubmitting(true);
    const res = await requestPartnerWithdrawal({
      amount_naira: amt,
      bank_code: bankCode,
      bank_name: bankName,
      account_number: acctNum.replace(/\D/g, ""),
      account_name: acctName,
    }).catch(() => ({
      ok: false as const,
      error: "Could not confirm your withdrawal. Check your withdrawal history before trying again.",
    }));
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast.success(res.message ?? "Withdrawal submitted!");
    onSuccess();
    onClose();
  }

  return (
    <div>
      {/* Balance + daily limit bar */}
      <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-surface-alt p-3.5 text-xs">
        <div>
          <span className="text-muted-foreground">Available balance</span>
          <p className="mt-0.5 text-base font-bold text-foreground tabular-nums">{naira(availableKobo)}</p>
        </div>
        <div>
          <span className="text-muted-foreground">Left today</span>
          <p className="mt-0.5 text-base font-bold text-[var(--hub-blue)] tabular-nums">{naira(remainingDailyKobo)}</p>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-2xl border border-[#F09A9A] bg-[#FDEEEE] p-3 text-sm text-[#921F1F]"
        >
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {maxAllowedKobo < minKobo ? (
        <div className="mt-4 rounded-2xl border border-[#F6C970] bg-[#FDF3E0] p-4 text-sm text-[#66450C]">
          You have reached today&apos;s daily withdrawal cap ({naira(maxDailyKobo)}). You can withdraw the rest
          tomorrow.
        </div>
      ) : (
        <form onSubmit={handleWithdraw} className="mt-4 space-y-4">
          <fieldset className="min-w-0 space-y-4" disabled={resolving || submitting}>
            <div>
              <label htmlFor="wd-bank-search" className="mb-1.5 block text-xs font-bold text-foreground">
                Select Nigerian Bank
              </label>
              <div className="relative mb-2">
                <MagnifyingGlass
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B778C]"
                />
                <input
                  id="wd-bank-search"
                  type="text"
                  value={bankQuery}
                  onChange={(e) => {
                    setBankQuery(e.target.value);
                    setBankCode("");
                    setBankName("");
                    setVerified(false);
                    setAcctName("");
                  }}
                  placeholder="Search banks"
                  className={`${INPUT_CLS} pl-9!`}
                />
              </div>
              <select
                aria-label="Bank name"
                value={bankCode}
                onChange={(e) => {
                  const c = e.target.value;
                  const found = banks.find((b) => b.code === c);
                  setBankCode(c);
                  setBankName(found?.name ?? "");
                  setVerified(false);
                  setAcctName("");
                }}
                className={INPUT_CLS}
                disabled={bankLoading}
              >
                <option value="">{bankLoading ? "Loading banks…" : "Choose bank"}</option>
                {!bankQuery && savedBank.code && !banks.some((b) => b.code === savedBank.code) ? (
                  <option value={savedBank.code}>{savedBank.name ?? savedBank.code}</option>
                ) : null}
                {filteredBanks.map((b) => (
                  <option key={`${b.code}-${b.name}`} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 10-digit account number + live Paystack lookup */}
            <div>
              <label htmlFor="wd-acct" className="mb-1.5 block text-xs font-bold text-foreground">
                10-digit Account Number
              </label>
              <div className="flex gap-2">
                <input
                  id="wd-acct"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={acctNum}
                  onChange={(e) => {
                    setAcctNum(e.target.value.replace(/\D/g, "").slice(0, 10));
                    setVerified(false);
                    setAcctName("");
                  }}
                  placeholder="0123456789"
                  className={`${INPUT_CLS} font-mono tracking-wider`}
                />
                <button
                  type="button"
                  onClick={handleVerifyBank}
                  disabled={resolving || acctNum.length !== 10 || !bankCode}
                  className="shrink-0 rounded-xl bg-[#2563B3] px-4 text-xs font-bold text-white hover:bg-[#1F559B] disabled:opacity-50"
                >
                  {resolving ? "Checking…" : "Verify"}
                </button>
              </div>
              {verified && acctName ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#ECFAF2] px-3 py-1.5 text-xs font-bold text-[#0F6B3F]">
                  <CheckCircle size={15} weight="fill" /> {acctName}
                </p>
              ) : null}
            </div>

            {/* Amount */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="wd-amt" className="text-xs font-bold text-foreground">
                  Amount to withdraw (₦)
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAmountNaira(String(minNaira))}
                    className="rounded-lg bg-info-soft px-2 py-2 text-xs font-bold text-foreground"
                  >
                    Min {naira(minKobo)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmountNaira(String(maxNaira))}
                    className="rounded-lg bg-[#FDF3E0] px-2 py-2 text-xs font-bold text-[#66450C]"
                  >
                    Max {naira(maxAllowedKobo)}
                  </button>
                </div>
              </div>
              <input
                id="wd-amt"
                type="number"
                min={minNaira}
                max={maxNaira}
                step={1}
                required
                value={amountNaira}
                onChange={(e) => setAmountNaira(e.target.value)}
                className={`${INPUT_CLS} font-bold tabular-nums`}
              />
            </div>
          </fieldset>
          <button type="submit" disabled={submitting || resolving || !verified} className="hub-btn mt-2 w-full">
            {submitting
              ? "Processing withdrawal…"
              : `Withdraw ${Number(amountNaira) > 0 ? naira(Number(amountNaira) * 100) : ""}`}
            <ArrowRight size={16} weight="bold" />
          </button>
        </form>
      )}
    </div>
  );
}
