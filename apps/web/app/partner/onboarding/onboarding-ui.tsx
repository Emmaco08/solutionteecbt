"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, WarningCircle } from "@phosphor-icons/react";
import { toast } from "sonner";
import { ProfileFields, usePartnerProfile } from "../_components/profile-fields";
import { partnerPath } from "@/lib/partner-shared";
import { completePartnerRegistration, partnerSignOut } from "../actions";
import { AuthInput, PartnerAuthShell } from "../_components/auth-shell";

const INPUT_CLS = "hub-input";

export function PartnerOnboardingClient({
  isSubdomain,
  defaultName,
  email,
}: {
  isSubdomain: boolean;
  defaultName: string;
  email: string;
}) {
  const profile = usePartnerProfile();
  const router = useRouter();
  const [fullName, setFullName] = useState(defaultName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (fullName.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    setBusy(true);
    const res = await completePartnerRegistration({
      full_name: fullName.trim(),
      ...profile[0],
    });
    if (!res.ok) {
      setError(res.error);
      setBusy(false);
      return;
    }
    toast.success(`Partner account ready! Your referral code is ${res.data?.referral_code ?? ""}`);
    router.replace(partnerPath("/dashboard", isSubdomain));
    router.refresh();
  }

  return (
    <PartnerAuthShell
      title="Finish your profile"
      subtitle={`Signed in as ${email}. Tell us a little about how you reach students to generate your referral code.`}
      isSubdomain={isSubdomain}
      footer={
        <form action={partnerSignOut}>
          <button type="submit" className="text-xs font-semibold text-[var(--hub-blue)] hover:underline">
            Use a different account (Sign out)
          </button>
        </form>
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="po-name" className="mb-1.5 block text-xs font-bold text-foreground">
            Your full name
          </label>
          <AuthInput
            id="po-name"
            autoComplete="name"
            maxLength={120}
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Mrs. Folake Adeyemi"
            className={INPUT_CLS}
          />
        </div>

        <ProfileFields profile={profile} />
        <button type="submit" disabled={busy} className="hub-btn w-full">
          {busy ? "Generating your code…" : "Get my referral code"}
          <ArrowRight size={16} weight="bold" />
        </button>
      </form>
    </PartnerAuthShell>
  );
}
