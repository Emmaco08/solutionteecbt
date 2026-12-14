"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, WarningCircle } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  PARTNER_HEARD_FROM,
  PARTNER_INDUSTRIES,
  partnerPath,
  type PartnerHeardFrom,
  type PartnerIndustry,
} from "@/lib/partner-shared";
import { completePartnerRegistration, partnerSignOut } from "../actions";
import { PartnerAuthShell } from "../_components/auth-shell";

const INPUT_CLS =
  "h-11 w-full rounded-xl border border-[#DCE2EB] bg-white px-3.5 text-sm text-[#06132B] placeholder:text-[#6B778C] focus:border-[#2563B3] focus:outline-none focus:ring-2 focus:ring-[#2563B3]/20";

export function PartnerOnboardingClient({
  isSubdomain,
  defaultName,
  email,
}: {
  isSubdomain: boolean;
  defaultName: string;
  email: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(defaultName);
  const [orgName, setOrgName] = useState("");
  const [industry, setIndustry] = useState<PartnerIndustry>("school");
  const [industryOther, setIndustryOther] = useState("");
  const [heardFrom, setHeardFrom] = useState<PartnerHeardFrom>("printed_letter");
  const [heardOther, setHeardOther] = useState("");
  const [phone, setPhone] = useState("");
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
      organization_name: orgName.trim(),
      industry,
      industry_other: industry === "other" ? industryOther.trim() : "",
      heard_from: heardFrom,
      heard_from_other: heardFrom === "other" ? heardOther.trim() : "",
      phone: phone.trim(),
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
      title="Finish setting up your Partner Hub"
      subtitle={`Signed in as ${email}. Tell us a little about how you reach students to generate your referral code.`}
      isSubdomain={isSubdomain}
      footer={
        <form action={partnerSignOut}>
          <button type="submit" className="text-xs font-semibold text-[#98B6DB] hover:text-white hover:underline">
            Use a different account (Sign out)
          </button>
        </form>
      }
    >
      {error ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#F09A9A] bg-[#FDEEEE] p-3.5 text-sm text-[#921F1F]">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="po-name" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
            Your full name *
          </label>
          <input
            id="po-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Mrs. Folake Adeyemi"
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label htmlFor="po-org" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
            School, tutorial class or centre name <span className="font-normal text-[#6B778C]">(optional)</span>
          </label>
          <input
            id="po-org"
            type="text"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="e.g. Excel JAMB CBT Centre"
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label htmlFor="po-ind" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
            Your industry *
          </label>
          <select
            id="po-ind"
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
            <label htmlFor="po-ind-other" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
              Specify industry
            </label>
            <input
              id="po-ind-other"
              type="text"
              value={industryOther}
              onChange={(e) => setIndustryOther(e.target.value)}
              placeholder="e.g. Bookshop / Community youth leader"
              className={INPUT_CLS}
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="po-heard" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
            How did you hear about SolutionTee? *
          </label>
          <select
            id="po-heard"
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
            <label htmlFor="po-heard-other" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
              Tell us where you heard about us
            </label>
            <input
              id="po-heard-other"
              type="text"
              value={heardOther}
              onChange={(e) => setHeardOther(e.target.value)}
              placeholder="Short note"
              className={INPUT_CLS}
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="po-phone" className="mb-1.5 block text-xs font-bold text-[#0B1F44]">
            WhatsApp / Phone <span className="font-normal text-[#6B778C]">(optional)</span>
          </label>
          <input
            id="po-phone"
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
          className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#F2B233] px-5 text-sm font-bold text-[#0B1F44] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
        >
          {busy ? "Generating your code…" : "Generate My Referral Code"}
          <ArrowRight size={16} weight="bold" />
        </button>
      </form>
    </PartnerAuthShell>
  );
}
