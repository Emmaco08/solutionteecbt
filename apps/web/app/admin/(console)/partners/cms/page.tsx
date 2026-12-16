import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowSquareOut } from "@phosphor-icons/react/ssr";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { naira } from "@/lib/money";
import { PageHeader, PageSkeleton } from "@/components/admin/ui";
import { mergePartnerCms } from "@/lib/partner-cms";
import { PartnerCmsEditor } from "./editor";

export const metadata: Metadata = { title: "Partner Hub CMS" };

export default function PartnerCmsPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={10} />}>
      <PartnerCmsContent />
    </Suspense>
  );
}

async function PartnerCmsContent() {
  await requireStaff(["super_admin", "admin"]);
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_settings")
    .select("key, value")
    .in("key", ["partner_cms", "partner_hub"]);

  const map = Object.fromEntries((data ?? []).map((r) => [r.key, r.value as Record<string, unknown>]));
  const hub = map.partner_hub ?? {};
  const prem = (hub.premium_commission ?? {}) as { enabled?: boolean; mode?: string; value?: number };
  const disc = (hub.student_discount ?? {}) as { enabled?: boolean; pct?: number };

  const livePreview = {
    rate: naira(Number(hub.per_student_kobo ?? 10000)),
    minWithdrawal: naira(Number(hub.min_withdrawal_kobo ?? 200000)),
    maxDailyWithdrawal: naira(Number(hub.max_daily_withdrawal_kobo ?? 5000000)),
    premiumRate:
      prem.enabled && prem.value
        ? prem.mode === "fixed"
          ? naira(prem.value)
          : `${prem.value}%`
        : "off",
    discountPct: disc.enabled && disc.pct ? `${disc.pct}%` : "off",
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Partner Hub Landing Page CMS"
        description="Edit every heading, paragraph, card, quiz question, FAQ, and turn any section on or off on partnerhub.solutiontee.com. Changes go live the moment you save."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/partners"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border bg-card px-3.5 text-sm font-bold hover:bg-muted"
            >
              <ArrowLeft size={16} weight="bold" />
              Partnering Hub
            </Link>
            <a
              href="https://partnerhub.solutiontee.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border bg-card px-3.5 text-sm font-bold hover:bg-muted"
            >
              Open live page
              <ArrowSquareOut size={16} weight="bold" />
            </a>
          </div>
        }
      />
      <PartnerCmsEditor initial={mergePartnerCms(map.partner_cms)} live={livePreview} />
    </div>
  );
}
