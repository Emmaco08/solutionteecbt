"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { partnerPath } from "@/lib/partner-shared";

export function PartnerAuthShell({
  title,
  subtitle,
  isSubdomain,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  isSubdomain: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-[#06132B] px-4 py-8 text-white sm:py-12">
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
        aria-hidden
      />
      <div className="relative mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center">
        <div className="mb-6 flex items-center justify-between">
          <Link href={partnerPath("/", isSubdomain)} className="inline-flex items-center gap-2.5 text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/favicon.svg" alt="" className="size-9 rounded-xl" />
            <span className="text-base font-bold tracking-tight">
              SolutionTee <span className="text-[#F2B233]">Partnering Hub</span>
            </span>
          </Link>
          <Link
            href={partnerPath("/", isSubdomain)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#98B6DB] hover:text-white"
          >
            <ArrowLeft size={14} weight="bold" /> Back
          </Link>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white p-6 text-[#06132B] shadow-[0_28px_64px_-20px_rgba(0,0,0,.6)] sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1F44]">{title}</h1>
          <p className="mt-1.5 text-sm text-[#4F5B70]">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        {footer ? <div className="mt-5 text-center text-sm text-[#C9D5EA]">{footer}</div> : null}
        <p className="mt-6 text-center text-[11px] leading-relaxed text-[#6F84A9]">
          SolutionTee CBT is an independent exam-practice platform and is not affiliated with or endorsed by JAMB, WAEC or NECO.
        </p>
      </div>
    </div>
  );
}

export function GoogleAuthButton({
  isSubdomain,
  label = "Continue with Google",
  onError,
}: {
  isSubdomain: boolean;
  label?: string;
  onError: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);

  async function startGoogle() {
    setBusy(true);
    onError("");
    try {
      const supabase = createClient();
      const callbackUrl = `${window.location.origin}${partnerPath("/auth/callback", isSubdomain)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) {
        onError(error.message || "Google sign-in could not start. Try email and password instead.");
        setBusy(false);
      }
    } catch {
      onError("Google sign-in could not start. Check your internet and try again.");
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={startGoogle}
      disabled={busy}
      className="flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-[#DCE2EB] bg-white px-4 text-sm font-bold text-[#0B1F44] shadow-xs transition-colors hover:bg-[#F4F6FA] disabled:opacity-60"
    >
      {/* Official Google G asset copied from /apps/mobile/assets/third_party */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/third-party/google_g.png" alt="" className="size-5" />
      <span>{busy ? "Opening Google…" : label}</span>
    </button>
  );
}
