"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle, Eye, EyeSlash, WarningCircle } from "@phosphor-icons/react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ProfileFields, usePartnerProfile } from "../_components/profile-fields";
import { partnerPath } from "@/lib/partner-shared";
import { completePartnerRegistration } from "../actions";
import { GoogleAuthButton, PartnerAuthShell } from "../_components/auth-shell";

const INPUT_CLS = "hub-input";

export function PartnerSignupClient({ isSubdomain }: { isSubdomain: boolean }) {
  const profile = usePartnerProfile();
  const router = useRouter();
  const [step, setStep] = useState<"form" | "profile" | "verify">("form");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleStartSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (fullName.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(password)) {
      setError("Use at least 8 characters with letters and at least one number.");
      return;
    }
    if (step === "form") {
      setStep("profile");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/partner/auth/sign-up", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password, fullName: fullName.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "We could not start your registration. Try again.");
        setBusy(false);
        return;
      }
      setInfo(json.message ?? `We sent a verification code to ${email.trim()}.`);
      setStep("verify");
    } catch {
      setError("Network error. Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const code = otp.replace(/\D/g, "");
    if (code.length < 6) {
      setError("Enter the code sent to your email.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: vErr } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code,
        type: "signup",
      });
      if (vErr) {
        setError(vErr.message || "That code is invalid or expired. Check your email and try again.");
        setBusy(false);
        return;
      }

      const reg = await completePartnerRegistration({
        full_name: fullName.trim(),
        ...profile[0],
      });
      if (!reg.ok) {
        setError(reg.error);
        setBusy(false);
        return;
      }

      toast.success(`Welcome! Your referral code is ${reg.data?.referral_code ?? ""}`);
      router.replace(partnerPath("/dashboard", isSubdomain));
      router.refresh();
    } catch {
      setError("Could not finish verification. Try again.");
      setBusy(false);
    }
  }

  return (
    <PartnerAuthShell
      step={step === "form" ? 1 : step === "profile" ? 2 : 3}
      steps={3}
      title={
        step === "form" ? "Create your account" : step === "profile" ? "Tell us about yourself" : "Confirm your email"
      }
      subtitle={
        step === "form"
          ? "Join Partner Hub for free and get your referral code."
          : step === "profile"
            ? "Help us understand how you reach students."
            : "Enter the verification code from your inbox."
      }
      isSubdomain={isSubdomain}
      footer={
        <>
          Already have a partner account?{" "}
          <Link href={partnerPath("/login", isSubdomain)} className="font-bold text-[var(--hub-blue)] hover:underline">
            Log in
          </Link>
        </>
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

      {step === "form" ? (
        <div className="space-y-5">
          <GoogleAuthButton isSubdomain={isSubdomain} label="Sign up with Google" onError={setError} />

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-muted-foreground">
              or register with email
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleStartSignup} className="space-y-4">
            <div>
              <label htmlFor="p-name" className="mb-1.5 block text-xs font-bold text-foreground">
                Your full name
              </label>
              <input
                id="p-name"
                type="text"
                autoComplete="name"
                maxLength={120}
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mr. Chuka Obi"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="p-email" className="mb-1.5 block text-xs font-bold text-foreground">
                Email address
              </label>
              <input
                id="p-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="p-password" className="mb-1.5 block text-xs font-bold text-foreground">
                Password
              </label>
              <div className="relative">
                <input
                  id="p-password"
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8+ characters with letters and numbers"
                  className={`${INPUT_CLS} hub-password`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPw ? <EyeSlash size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="hub-btn w-full">
              Continue <ArrowRight weight="bold" size={17} />
            </button>
          </form>
        </div>
      ) : step === "profile" ? (
        <form onSubmit={handleStartSignup} className="space-y-4">
          <ProfileFields profile={profile} />
          <button type="submit" disabled={busy} className="hub-btn w-full">
            {busy ? "Sending code…" : "Send verification code"} <ArrowRight weight="bold" size={17} />
          </button>
          <button
            type="button"
            className="w-full py-2 text-sm font-bold text-[var(--hub-blue)]"
            disabled={busy}
            onClick={() => {
              setStep("form");
              setError("");
            }}
          >
            Back to account details
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          {info ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#7FD8A6] bg-[#ECFAF2] p-3.5 text-sm text-[#0F6B3F]">
              <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
              <span>{info}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="p-otp" className="mb-1.5 block text-xs font-bold text-foreground">
              Verification code
            </label>
            <input
              id="p-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              className="hub-input text-center font-mono tracking-[.3em]"
              required
            />
          </div>

          <button type="submit" disabled={busy} className="hub-btn w-full">
            {busy ? "Activating your code…" : "Verify email"}
            <ArrowRight size={16} weight="bold" />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setStep("form");
              setOtp("");
              setError("");
            }}
            className="w-full py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Change email or resend code
          </button>
        </form>
      )}
    </PartnerAuthShell>
  );
}
