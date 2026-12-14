"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle, Eye, EyeSlash, WarningCircle } from "@phosphor-icons/react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  PARTNER_HEARD_FROM,
  PARTNER_INDUSTRIES,
  partnerPath,
  type PartnerHeardFrom,
  type PartnerIndustry,
} from "@/lib/partner-shared";
import { completePartnerRegistration } from "../actions";
import { GoogleAuthButton, PartnerAuthShell } from "../_components/auth-shell";

const INPUT_CLS =
  "h-11 w-full rounded-xl border border-[#DCE2EB] bg-white px-3.5 text-sm text-[#06132B] placeholder:text-[#6B778C] focus:border-[#2563B3] focus:outline-none focus:ring-2 focus:ring-[#2563B3]/20";

export function PartnerSignupClient({ isSubdomain }: { isSubdomain: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "verify">("form");
  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [industry, setIndustry] = useState<PartnerIndustry>("school");
  const [industryOther, setIndustryOther] = useState("");
  const [heardFrom, setHeardFrom] = useState<PartnerHeardFrom>("printed_letter");
  const [heardOther, setHeardOther] = useState("");
  const [phone, setPhone] = useState("");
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
      setError("Enter the 6-digit code sent to your email.");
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
        organization_name: orgName.trim(),
        industry,
        industry_other: industry === "other" ? industryOther.trim() : "",
        heard_from: heardFrom,
        heard_from_other: heardFrom === "other" ? heardOther.trim() : "",
        phone: phone.trim(),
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
      title={step === "form" ? "Create your partner account" : "Confirm your email"}
      subtitle={
        step === "form"
          ? "Get your unique SolutionTee CBT referral code in under 2 minutes."
          : `Enter the 6-digit code we sent to ${email.trim()}.`
      }
      isSubdomain={isSubdomain}
      footer={
        <>
          Already have a partner account?{" "}
          <Link href={partnerPath("/login", isSubdomain)} className="font-bold text-[#F2B233] hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {error ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#F09A9A] bg-[#FDEEEE] p-3.5 text-sm text-[#921F1F]">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {step === "form" ? (
        <div className="space-y-5">
          <GoogleAuthButton isSubdomain={isSubdomain} label="Sign up with Google" onError={setError} />

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-[#DCE2EB]" />
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#6B778C]">or register with email</span>
            <div className="h-px flex-1 bg-[#DCE2EB]" />
          </div>

          <form onSubmit={handleStartSignup} className="space-y-4">
            <div>
              <label htmlFor="p-name" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                Your full name *
              </label>
              <input
                id="p-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mr. Chuka Obi"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="p-org" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                School, tutorial class or centre name <span className="font-normal text-[#6B778C]">(optional)</span>
              </label>
              <input
                id="p-org"
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Bright Stars Tutorial Centre"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="p-industry" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                Your industry *
              </label>
              <select
                id="p-industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value as PartnerIndustry)}
                className={INPUT_CLS}
              >
                {PARTNER_INDUSTRIES.map((it) => (
                  <option key={it.value} value={it.value}>
                    {it.label}
                  </option>
                ))}
              </select>
            </div>

            {industry === "other" ? (
              <div>
                <label htmlFor="p-ind-other" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                  Describe your industry
                </label>
                <input
                  id="p-ind-other"
                  type="text"
                  value={industryOther}
                  onChange={(e) => setIndustryOther(e.target.value)}
                  placeholder="e.g. Bookshop / Education NGO"
                  className={INPUT_CLS}
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="p-heard" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                How did you hear about us? *
              </label>
              <select
                id="p-heard"
                value={heardFrom}
                onChange={(e) => setHeardFrom(e.target.value as PartnerHeardFrom)}
                className={INPUT_CLS}
              >
                {PARTNER_HEARD_FROM.map((it) => (
                  <option key={it.value} value={it.value}>
                    {it.label}
                  </option>
                ))}
              </select>
            </div>

            {heardFrom === "other" ? (
              <div>
                <label htmlFor="p-heard-other" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                  Where did you hear about us?
                </label>
                <input
                  id="p-heard-other"
                  type="text"
                  value={heardOther}
                  onChange={(e) => setHeardOther(e.target.value)}
                  placeholder="Tell us briefly"
                  className={INPUT_CLS}
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="p-email" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                Email address *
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
              <label htmlFor="p-password" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                Password *
              </label>
              <div className="relative">
                <input
                  id="p-password"
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters with letters & a number"
                  className={`${INPUT_CLS} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B778C] hover:text-[#0B1F44]"
                >
                  {showPw ? <EyeSlash size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="p-phone" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
                WhatsApp / Phone <span className="font-normal text-[#6B778C]">(optional)</span>
              </label>
              <input
                id="p-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0801 234 5678"
                className={INPUT_CLS}
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0B1F44] px-5 text-sm font-bold text-white transition-colors hover:bg-[#13284F] disabled:opacity-60"
            >
              {busy ? "Sending verification code…" : "Create Partner Account"}
              <ArrowRight size={16} weight="bold" />
            </button>
          </form>
        </div>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          {info ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#7FD8A6] bg-[#ECFAF2] p-3.5 text-sm text-[#0F6B3F]">
              <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
              <span>{info}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="p-otp" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
              6-digit verification code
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
              className="h-13 w-full rounded-xl border border-[#DCE2EB] bg-[#FAFBFD] px-4 text-center font-mono text-2xl font-bold tracking-[0.35em] text-[#0B1F44] focus:border-[#2563B3] focus:outline-none focus:ring-2 focus:ring-[#2563B3]/20"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#F2B233] px-5 text-sm font-bold text-[#0B1F44] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
          >
            {busy ? "Activating your code…" : "Verify & Get My Referral Code"}
            <ArrowRight size={16} weight="bold" />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setStep("form");
              setError("");
            }}
            className="w-full py-2 text-xs font-semibold text-[#4F5B70] hover:text-[#0B1F44]"
          >
            Change email or resend code
          </button>
        </form>
      )}
    </PartnerAuthShell>
  );
}
