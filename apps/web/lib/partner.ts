import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { headers } from "next/headers";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import type { Database } from "@solutiontee/shared/database";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { mergePartnerCms } from "./partner-cms";
import type { PartnerDashboardPayload, PartnerPublicConfig } from "./partner-shared";

const FALLBACK_PUBLIC: PartnerPublicConfig = {
  enabled: true,
  require_approval: false,
  show_rates_public: true,
  per_student_kobo: 10000,
  qualify_on: "first_test",
  min_withdrawal_kobo: 200000,
  max_daily_withdrawal_kobo: 5000000,
  payout_mode: "manual",
  premium_commission: { enabled: false, mode: "percent", value: 10, scope: "first_only" },
  student_discount: { enabled: false, pct: 10, scope: "first_only" },
  stats: { questions: 33000, subjects: 18, study_items: 360 },
  sample_plan_kobo: 200000,
  examLogos: true,
  cms: mergePartnerCms(null),
};

/** Cached public configuration for partnerhub.solutiontee.com landing page (refreshed on Admin save). */
export async function partnerPublicConfig(): Promise<PartnerPublicConfig> {
  "use cache";
  cacheLife("minutes");
  cacheTag("partner-hub");
  if (!env.supabaseUrl || !env.supabasePublishableKey) return FALLBACK_PUBLIC;
  try {
    const sb = createPlainClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const [{ data }, cmsPublic, extraSettings] = await Promise.all([
      sb.rpc("partner_public_config"),
      sb.from("app_settings").select("value").eq("key", "partner_cms").maybeSingle(),
      env.supabaseSecretKey
        ? createPlainClient<Database>(env.supabaseUrl, env.supabaseSecretKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          })
            .from("app_settings")
            .select("key, value")
            .in("key", ["exam_logos", "partner_cms"])
        : Promise.resolve({ data: null }),
    ]);
    if (!data || typeof data !== "object") return FALLBACK_PUBLIC;
    const raw = data as unknown as Partial<PartnerPublicConfig>;
    const byKey = Object.fromEntries((extraSettings.data ?? []).map((r) => [r.key, r.value]));
    const examLogosVal = (byKey.exam_logos as { on?: boolean } | undefined)?.on;
    const cmsRaw = byKey.partner_cms ?? cmsPublic.data?.value ?? null;
    return {
      ...FALLBACK_PUBLIC,
      ...raw,
      stats: { ...FALLBACK_PUBLIC.stats, ...(raw.stats ?? {}) },
      premium_commission: { ...FALLBACK_PUBLIC.premium_commission, ...(raw.premium_commission ?? {}) },
      student_discount: { ...FALLBACK_PUBLIC.student_discount, ...(raw.student_discount ?? {}) },
      examLogos: examLogosVal !== false,
      cms: mergePartnerCms(cmsRaw),
    };
  } catch {
    return FALLBACK_PUBLIC;
  }
}

/** True when the current request arrived on partnerhub.solutiontee.com (for clean root URLs vs /partner/* in dev). */
export async function isPartnerSubdomain(): Promise<boolean> {
  const h = await headers();
  return (h.get("x-forwarded-host") ?? h.get("host") ?? "").startsWith("partnerhub.");
}

/** Fetches the signed-in user's partner dashboard payload (RLS + SECURITY DEFINER RPC). */
export async function partnerDashboardData(): Promise<{
  signedIn: boolean;
  userEmail: string;
  userName: string;
  payload: PartnerDashboardPayload | null;
}> {
  const supabase = await createClient();
  const { data: claimData } = await supabase.auth.getClaims();
  const claims = claimData?.claims;
  if (!claims?.sub) return { signedIn: false, userEmail: "", userName: "", payload: null };

  const { data, error } = await supabase.rpc("partner_dashboard");
  if (error) {
    return {
      signedIn: true,
      userEmail: String(claims.email ?? ""),
      userName: String((claims.user_metadata as Record<string, unknown> | undefined)?.full_name ?? ""),
      payload: null,
    };
  }
  return {
    signedIn: true,
    userEmail: String(claims.email ?? ""),
    userName: String((claims.user_metadata as Record<string, unknown> | undefined)?.full_name ?? ""),
    payload: data as unknown as PartnerDashboardPayload,
  };
}
