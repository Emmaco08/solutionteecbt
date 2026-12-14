"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeSlash, WarningCircle } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { partnerPath } from "@/lib/partner-shared";
import { AuthInput, GoogleAuthButton, PartnerAuthShell } from "../_components/auth-shell";

const INPUT_CLS = "hub-input";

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
      title="Welcome back"
      subtitle="Log in to manage your referrals and earnings."
      isSubdomain={isSubdomain}
      footer={
        <>
          New to Partner Hub?{" "}
          <Link href={partnerPath("/signup", isSubdomain)} className="font-bold text-[var(--hub-blue)] hover:underline">
            Create a free account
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

      <div className="space-y-5">
        <GoogleAuthButton isSubdomain={isSubdomain} label="Continue with Google" onError={setError} />

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-muted-foreground">
            or log in with email
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="pl-email" className="mb-1.5 block text-xs font-bold text-foreground">
              Email address
            </label>
            <AuthInput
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
              <label htmlFor="pl-password" className="text-xs font-bold text-foreground">
                Password
              </label>
              <Link
                href={partnerPath("/forgot", isSubdomain)}
                className="text-xs font-semibold text-[var(--hub-blue)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <AuthInput
                id="pl-password"
                type={showPw ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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

          <button type="submit" disabled={busy} className="hub-btn w-full">
            {busy ? "Signing in…" : "Log in"}
            <ArrowRight size={16} weight="bold" />
          </button>
        </form>
      </div>
    </PartnerAuthShell>
  );
}
