"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "./theme";
import { ArrowLeft, Check, Envelope, User, LockSimple } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { partnerPath } from "@/lib/partner-shared";

import { Brand } from "./brand";
import { Portrait } from "./hero";

export function PartnerAuthShell({
  title,
  subtitle,
  isSubdomain,
  children,
  footer,
  step,
  steps,
}: {
  title: string;
  subtitle: string;
  isSubdomain: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  step?: number;
  steps?: number;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(title);
  useEffect(() => {
    if (previous.current !== title) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      previous.current = title;
    }
  }, [title]);
  return (
    <main className="hub-auth grid min-h-dvh lg:grid-cols-[46%_54%]">
      <aside className="hub-sky relative flex min-w-0 flex-col overflow-hidden lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center justify-between px-[5vw] py-5 lg:py-10">
          <Brand isSubdomain={isSubdomain} />
          <div className="lg:hidden">
            <ThemeToggle />
          </div>
        </div>
        <div className="my-auto hidden px-[5vw] py-6 lg:block">
          <p className="text-[clamp(36px,3.6vw,64px)] leading-[1.12] font-bold tracking-[-.045em]">
            Help students.
            <br />
            <span className="text-[var(--hub-blue)]">Earn rewards.</span>
          </p>
          <p className="mt-5 max-w-sm leading-relaxed text-muted-foreground">
            Share SolutionTee CBT with your community and track every referral in one place.
          </p>
        </div>
        <div className="mx-auto hidden w-[min(90%,54dvh)] lg:block">
          <Portrait />
        </div>
      </aside>
      <div className="hub-auth-pane">
        <div className="mx-auto w-full max-w-[460px]">
          <div className="hidden items-center justify-between lg:flex mb-6">
            <Link
              className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground"
              href={partnerPath("/", isSubdomain)}
            >
              <ArrowLeft size={16} weight="bold" />
              Back to home
            </Link>
            <ThemeToggle />
          </div>
          {step && steps && (
            <ol className="hub-steps-auth" aria-label="Progress">
              {(steps === 3 ? ["Account", "Profile", "Verify"] : ["Email", "New password"]).map((name, i) => (
                <li key={name} aria-current={step === i + 1 ? "step" : undefined} data-reached={step > i}>
                  <span>{step > i + 1 ? <Check size={15} weight="bold" /> : i + 1}</span>
                  {name}
                </li>
              ))}
            </ol>
          )}
          <div key={title} className="hub-enter hub-form-panel">
            <h1
              ref={heading}
              tabIndex={-1}
              className="outline-none text-[32px] leading-tight font-bold tracking-[-.045em] sm:text-4xl"
            >
              {title}
            </h1>
            <p className="mt-2 mb-6 text-[15px] leading-relaxed break-words text-muted-foreground">{subtitle}</p>
            {children}
          </div>
          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
          <p className="mt-6 border-t pt-4 text-center text-xs leading-relaxed text-muted-foreground">
            SolutionTee CBT is an independent exam-practice platform and is not affiliated with or endorsed by JAMB,
            WAEC or NECO.
          </p>
        </div>
      </div>
    </main>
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
      className="hub-btn hub-outline w-full hover:bg-muted disabled:opacity-60"
    >
      {/* Official Google G asset copied from /apps/mobile/assets/third_party */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/third-party/google_g.png" alt="" className="size-5" />
      <span>{busy ? "Opening Google…" : label}</span>
    </button>
  );
}

export function AuthInput(props: React.ComponentProps<"input">) {
  const Icon = props.autoComplete === "name" ? User : props.type === "email" ? Envelope : LockSimple;
  return (
    <div className="hub-field">
      <Icon size={20} aria-hidden="true" />
      <input {...props} />
    </div>
  );
}
