import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ErrorState, PageSkeleton } from "@/components/admin/ui";
import { AdminPartnersUI, type AdminPartnerOverview } from "./partners-ui";

export const metadata = { title: "Partnering Hub" };

export default function AdminPartnersPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={8} />}>
      <PartnersContent />
    </Suspense>
  );
}

async function PartnersContent() {
  await requireStaff(["super_admin", "admin"]);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_partner_overview");
  if (error || !data) return <ErrorState message={error?.message ?? "Could not load Partnering Hub data."} />;
  return <AdminPartnersUI data={data as unknown as AdminPartnerOverview} />;
}
