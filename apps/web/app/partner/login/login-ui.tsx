"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeSlash, WarningCircle } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { partnerPath } from "@/lib/partner-shared";
import { GoogleAuthButton, PartnerAuthShell } from "../_components/auth-shell";

const INPUT_CLS =
  "h-11 w-full rounded-xl border border-[#DCE2EB] bg-white px-3.5 text-sm text-[#06132B] placeholder:text-[#6B778C] focus:border-[#2563B3] focus:outline-none focus:ring-2 focus:ring-[#2563B3]/20";

export function PartnerLoginClient({ isSubdomain, initialError }: { isSubdomain: boolean; initialError?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError ?? "");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: signErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (signErr) {
        setError(
          /invalid login/i.test(signErr.message)
            ? "That email or password is not correct. Try again or reset your password."
            : signErr.message,
        );
        setBusy(false);
        return;
      }

      const { data } = await supabase.rpc("partner_dashboard");
      const registered = Boolean((data as { registered?: boolean } | null)?.registered);
      router.replace(partnerPath(registered ? "/dashboard" : "/onboarding", isSubdomain));
      router.refresh();
    } catch {
      setError("Network error. Check your internet connection and try again.");
      setBusy(false);
    }
  }

  return (
    <PartnerAuthShell
      title="Welcome back, Partner"
      subtitle="Log in to view your referral code, student sign-ups, and bank withdrawals."
      isSubdomain={isSubdomain}
      footer={
        <>
          New to SolutionTee Partnering Hub?{" "}
          <Link href={partnerPath("/signup", isSubdomain)} className="font-bold text-[#F2B233] hover:underline">
            Create free account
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

      <div className="space-y-5">
        <GoogleAuthButton isSubdomain={isSubdomain} label="Continue with Google" onError={setError} />

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-[#DCE2EB]" />
          <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#6B778C]">or log in with email</span>
          <div className="h-px flex-1 bg-[#DCE2EB]" />
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="pl-email" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
              Email address
            </label>
            <input
              id="pl-email"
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
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="pl-password" className="text-xs font-bold text-[#0B1F44]">
                Password
              </label>
              <Link href={partnerPath("/forgot", isSubdomain)} className="text-xs font-semibold text-[#2563B3] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="pl-password"
                type={showPw ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0B1F44] px-5 text-sm font-bold text-white transition-colors hover:bg-[#13284F] disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Log in to Dashboard"}
            <ArrowRight size={16} weight="bold" />
          </button>
        </form>
      </div>
    </PartnerAuthShell>
  );
}
