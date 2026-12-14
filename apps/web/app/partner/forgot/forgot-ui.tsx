"use client";
import { CodeInput } from "../_components/code-input";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, WarningCircle } from "@phosphor-icons/react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { partnerPath } from "@/lib/partner-shared";
import { AuthInput, PartnerAuthShell } from "../_components/auth-shell";

const INPUT_CLS = "hub-input";

export function PartnerForgotClient({ isSubdomain }: { isSubdomain: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [length, setLength] = useState(6);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const json = (await res.json().catch(() => ({}))) as { codeLength?: number; message?: string; error?: string };
      if (!res.ok) {
        setError(json.error ?? "Could not send a reset code. Try again.");
        setBusy(false);
        return;
      }
      setLength(json.codeLength ?? 6);
      setCode("");
      if (step === "reset") toast.success("Check your email for a new code.");
      setStep("reset");
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function finishReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(password)) {
      setError("Use at least 8 characters with letters and at least one number.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: vErr } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code.replace(/\D/g, ""),
        type: "recovery",
      });
      if (vErr) {
        setError("That reset code is invalid or expired.");
        setBusy(false);
        return;
      }
      const { error: uErr } = await supabase.auth.updateUser({ password });
      if (uErr) {
        setError(uErr.message || "Could not update password.");
        setBusy(false);
        return;
      }
      toast.success("Password updated!");
      router.replace(partnerPath("/dashboard", isSubdomain));
      router.refresh();
    } catch {
      setError("Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <PartnerAuthShell
      step={step === "email" ? 1 : 2}
      steps={2}
      title={step === "email" ? "Reset your password" : "Choose a new password"}
      subtitle={
        step === "email"
          ? "Enter your partner email and we'll send a reset code."
          : "Enter the code from your email and choose a new password."
      }
      isSubdomain={isSubdomain}
      footer={
        <Link href={partnerPath("/login", isSubdomain)} className="font-bold text-[var(--hub-blue)] hover:underline">
          Back to login
        </Link>
      }
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#F09A9A] bg-[#FDEEEE] p-3.5 text-sm text-[#921F1F]"
        >
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {step === "email" ? (
        <form onSubmit={sendCode} className="space-y-4">
          <div>
            <label htmlFor="pf-email" className="mb-1.5 block text-xs font-bold text-foreground">
              Email address
            </label>
            <AuthInput
              id="pf-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={INPUT_CLS}
            />
          </div>
          <button type="submit" disabled={busy} className="hub-btn w-full">
            {busy ? "Sending code…" : "Send reset code"}
            <ArrowRight size={16} weight="bold" />
          </button>
        </form>
      ) : (
        <form onSubmit={finishReset} className="space-y-4">
          <CodeInput value={code} onChange={setCode} length={length} email={email} reset />
          <div>
            <label htmlFor="pf-pw" className="mb-1.5 block text-xs font-bold text-foreground">
              New password
            </label>
            <AuthInput
              id="pf-pw"
              autoComplete="new-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8+ characters, letters & numbers"
              className={INPUT_CLS}
            />
          </div>
          <button type="submit" disabled={busy} className="hub-btn w-full">
            {busy ? "Updating…" : "Save new password"}
            <ArrowRight size={16} weight="bold" />
          </button>
          <div className="flex items-center justify-between gap-2 text-sm font-bold">
            <button
              type="button"
              className="min-h-11 text-muted-foreground hover:underline"
              disabled={busy}
              onClick={() => {
                setStep("email");
                setCode("");
                setError("");
              }}
            >
              Change email
            </button>
            <button
              type="button"
              className="min-h-11 text-[var(--hub-blue)] hover:underline"
              disabled={busy}
              onClick={() => void sendCode()}
            >
              Resend code
            </button>
          </div>
        </form>
      )}
    </PartnerAuthShell>
  );
}
