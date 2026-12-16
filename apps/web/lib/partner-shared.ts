export const PARTNER_INDUSTRIES = [
  { value: "school", label: "Secondary School" },
  { value: "tutorial_class", label: "Tutorial Class / Coaching Centre" },
  { value: "jamb_centre", label: "JAMB / CBT Centre" },
  { value: "cybercafe", label: "Cybercafé / Registration Point" },
  { value: "teacher", label: "Teacher / Private Tutor" },
  { value: "student_ambassador", label: "Student Ambassador" },
  { value: "content_creator", label: "Education Creator / Influencer" },
  { value: "other", label: "Other" },
  { value: "none", label: "None of these" },
] as const;

export const PARTNER_HEARD_FROM = [
  { value: "printed_letter", label: "Printed letter from SolutionTee" },
  { value: "school_visit", label: "In-person visit at our school / centre" },
  { value: "whatsapp", label: "WhatsApp message or group" },
  { value: "friend_colleague", label: "Friend or colleague" },
  { value: "social_media", label: "Social media (Facebook, Instagram, X, TikTok)" },
  { value: "search", label: "Google search" },
  { value: "other", label: "Other" },
] as const;

export type PartnerIndustry = (typeof PARTNER_INDUSTRIES)[number]["value"];
export type PartnerHeardFrom = (typeof PARTNER_HEARD_FROM)[number]["value"];
export type QualifyRule = "verified_signup" | "profile_complete" | "first_test";
export type PayoutMode = "manual" | "paystack_approve" | "paystack_auto";

export const INDUSTRY_LABEL: Record<string, string> = Object.fromEntries(
  PARTNER_INDUSTRIES.map((i) => [i.value, i.label]),
);

export const HEARD_LABEL: Record<string, string> = Object.fromEntries(
  PARTNER_HEARD_FROM.map((h) => [h.value, h.label]),
);

export const QUALIFY_LABEL: Record<QualifyRule, { title: string; short: string; detail: string }> = {
  verified_signup: {
    title: "Verified sign-up",
    short: "Student verifies email or signs in with Google",
    detail: "You earn a reward as soon as the student creates their account and verifies their email (or signs in with Google).",
  },
  profile_complete: {
    title: "Completed profile",
    short: "Student finishes sign-up and profile setup",
    detail: "You earn a reward once the student verifies their email and completes their profile setup on their phone.",
  },
  first_test: {
    title: "1 finished practice test",
    short: "Student verifies email and finishes 1 practice test",
    detail: "You earn a reward once the student verifies their email and submits their first practice test on their phone.",
  },
};

export const PAYOUT_MODE_LABEL: Record<PayoutMode, { title: string; detail: string }> = {
  manual: {
    title: "Manual bank transfer by Admin",
    detail: "You review each withdrawal request, transfer outside, and mark it paid in Admin.",
  },
  paystack_approve: {
    title: "Paystack Transfer (1-click Admin approval)",
    detail: "Partner submits withdrawal; you click Pay via Paystack in Admin to send instantly.",
  },
  paystack_auto: {
    title: "Paystack Automatic Instant Payout",
    detail: "Dispatches automatically via Paystack when a partner withdraws (within daily min/max limits).",
  },
};

import type { PartnerCms } from "./partner-cms";

export type PartnerPublicConfig = {
  enabled: boolean;
  require_approval: boolean;
  show_rates_public: boolean;
  per_student_kobo: number | null;
  qualify_on: QualifyRule;
  min_withdrawal_kobo: number;
  max_daily_withdrawal_kobo: number;
  payout_mode: PayoutMode;
  premium_commission: {
    enabled: boolean;
    mode?: "fixed" | "percent";
    value?: number;
    scope?: "first_only" | "every_payment";
  };
  student_discount: {
    enabled: boolean;
    pct?: number;
    scope?: "first_only" | "every_payment";
  };
  stats: {
    questions: number;
    subjects: number;
    study_items: number;
  };
  sample_plan_kobo: number;
  examLogos: boolean;
  cms: PartnerCms;
};

export type PartnerDashboardPayload = {
  registered: boolean;
  partner?: {
    full_name: string;
    email: string;
    organization_name: string | null;
    industry: string;
    heard_from: string;
    phone: string | null;
    referral_code: string;
    status: "pending_approval" | "active" | "paused" | "banned";
    trusted_centre: boolean;
    paused_reason: string | null;
    bank_code: string | null;
    bank_name: string | null;
    account_number: string | null;
    account_number_raw: string | null;
    account_name: string | null;
    bank_verified_at: string | null;
    created_at: string;
  };
  settings?: {
    enabled: boolean;
    per_student_kobo: number;
    qualify_on: QualifyRule;
    min_withdrawal_kobo: number;
    max_daily_withdrawal_kobo: number;
    payout_mode: PayoutMode;
    premium_commission: { enabled: boolean; mode: "fixed" | "percent"; value: number; scope: "first_only" | "every_payment" };
    student_discount: { enabled: boolean; pct: number; scope: "first_only" | "every_payment" };
  };
  summary?: {
    available_kobo: number;
    total_earned_kobo: number;
    premium_earned_kobo: number;
    total_withdrawn_kobo: number;
    today_withdrawn_kobo: number;
    remaining_daily_kobo: number;
    qualified_count: number;
    pending_count: number;
    blocked_count: number;
    premium_students_count: number;
  };
  referrals?: Array<{
    id: string;
    student_label: string;
    email_masked: string;
    status: "pending" | "qualified" | "blocked";
    reason: string | null;
    signup_reward_kobo: number;
    premium_kobo: number;
    created_at: string;
    qualified_at: string | null;
  }>;
  ledger?: Array<{
    id: string;
    kind: string;
    amount_kobo: number;
    note: string;
    created_at: string;
  }>;
  withdrawals?: Array<{
    id: string;
    amount_kobo: number;
    status: "pending" | "processing" | "paid" | "failed" | "rejected";
    payout_mode: PayoutMode;
    bank_name: string;
    account_masked: string;
    account_name: string;
    admin_note: string | null;
    fail_reason: string | null;
    created_at: string;
    paid_at: string | null;
  }>;
};

/** Returns clean partner links whether hosted at partnerhub.solutiontee.com (root) or localhost (/partner). */
export function partnerPath(sub: string, isSubdomain: boolean): string {
  const clean = sub === "/" ? "" : sub.startsWith("/") ? sub : `/${sub}`;
  if (isSubdomain) return clean || "/";
  return `/partner${clean}`;
}
