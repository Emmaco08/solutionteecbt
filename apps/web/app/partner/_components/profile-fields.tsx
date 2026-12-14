import { useState } from "react";
import {
  PARTNER_INDUSTRIES,
  PARTNER_HEARD_FROM,
  type PartnerIndustry,
  type PartnerHeardFrom,
} from "@/lib/partner-shared";

export function usePartnerProfile() {
  return useState({
    organization_name: "",
    phone: "",
    industry: "school" as PartnerIndustry,
    industry_other: "",
    heard_from: "printed_letter" as PartnerHeardFrom,
    heard_from_other: "",
  });
}

export function ProfileFields({ profile }: { profile: ReturnType<typeof usePartnerProfile> }) {
  const [values, set] = profile;
  return (
    <>
      <label>
        School or organisation <span>(optional)</span>
        <input
          className="hub-input"
          autoComplete="organization"
          maxLength={120}
          value={values.organization_name}
          onChange={(e) => set({ ...values, organization_name: e.target.value })}
          placeholder="Bright Stars Tutorial Centre"
        />
      </label>
      <label>
        Which best describes you?
        <select
          className="hub-input"
          value={values.industry}
          onChange={(e) => set({ ...values, industry: e.target.value as PartnerIndustry, industry_other: "" })}
        >
          {PARTNER_INDUSTRIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      {values.industry === "other" && (
        <label className="hub-enter">
          Describe your work
          <input
            className="hub-input"
            maxLength={120}
            value={values.industry_other}
            onChange={(e) => set({ ...values, industry_other: e.target.value })}
            placeholder="e.g. Bookshop"
          />
        </label>
      )}
      <label>
        How did you hear about us?
        <select
          className="hub-input"
          value={values.heard_from}
          onChange={(e) => set({ ...values, heard_from: e.target.value as PartnerHeardFrom, heard_from_other: "" })}
        >
          {PARTNER_HEARD_FROM.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      {values.heard_from === "other" && (
        <label className="hub-enter">
          Where did you hear about us?
          <input
            className="hub-input"
            maxLength={120}
            value={values.heard_from_other}
            onChange={(e) => set({ ...values, heard_from_other: e.target.value })}
          />
        </label>
      )}
      <label>
        WhatsApp or phone <span>(optional)</span>
        <input
          className="hub-input"
          type="tel"
          autoComplete="tel"
          maxLength={24}
          value={values.phone}
          onChange={(e) => set({ ...values, phone: e.target.value })}
          placeholder="0801 234 5678"
        />
      </label>
    </>
  );
}
