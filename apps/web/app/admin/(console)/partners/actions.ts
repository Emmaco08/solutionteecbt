"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { hasBrevo } from "@/lib/env";
import { partnerWithdrawalPaidEmail, partnerWithdrawalRejectedEmail } from "@/lib/email-templates";
import { naira } from "@/lib/money";
import { friendlyError, type ActionResult } from "@/lib/result";

const money = () => requireStaff(["super_admin", "admin"]);

const SettingsSchema = z.object({
  enabled: z.boolean(),
  require_approval: z.boolean(),
  show_rates_public: z.boolean(),
  per_student_naira: z.coerce.number().int().min(0).max(100_000),
  qualify_on: z.enum(["verified_signup", "profile_complete", "first_test"]),
  min_withdrawal_naira: z.coerce.number().int().min(100).max(5_000_000),
  max_daily_withdrawal_naira: z.coerce.number().int().min(100).max(10_000_000),
  payout_mode: z.enum(["manual", "paystack_approve", "paystack_auto"]),
  prem_enabled: z.boolean(),
  prem_mode: z.enum(["fixed", "percent"]),
  prem_value: z.coerce.number().int().min(0).max(100_000),
  prem_scope: z.enum(["first_only", "every_payment"]),
  disc_enabled: z.boolean(),
  disc_pct: z.coerce.number().int().min(1).max(80),
  disc_scope: z.enum(["first_only", "every_payment"]),
});

export type PartnerSettingsForm = z.infer<typeof SettingsSchema>;

export async function savePartnerSettings(input: PartnerSettingsForm): Promise<ActionResult> {
  await money();
  const parsed = SettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your settings" };
  const v = parsed.data;
  if (v.max_daily_withdrawal_naira < v.min_withdrawal_naira) {
    return { ok: false, error: "Maximum daily withdrawal must be at least the minimum withdrawal." };
  }
  if (v.prem_mode === "percent" && (v.prem_value < 1 || v.prem_value > 80)) {
    return { ok: false, error: "Premium commission percentage must be between 1% and 80%." };
  }

  const supabase = await createClient();
  const payload = {
    enabled: v.enabled,
    require_approval: v.require_approval,
    show_rates_public: v.show_rates_public,
    per_student_kobo: v.per_student_naira * 100,
    qualify_on: v.qualify_on,
    min_withdrawal_kobo: v.min_withdrawal_naira * 100,
    max_daily_withdrawal_kobo: v.max_daily_withdrawal_naira * 100,
    payout_mode: v.payout_mode,
    premium_commission: {
      enabled: v.prem_enabled,
      mode: v.prem_mode,
      value: v.prem_mode === "fixed" ? v.prem_value * 100 : v.prem_value,
      scope: v.prem_scope,
    },
    student_discount: {
      enabled: v.disc_enabled,
      pct: v.disc_pct,
      scope: v.disc_scope,
    },
  };

  const { error } = await supabase.rpc("admin_partner_save_settings", { p: payload });
  if (error) return { ok: false, error: friendlyError(error) };
  updateTag("partner-hub");
  revalidatePath("/admin/partners");
  revalidatePath("/partner");
  return { ok: true, message: "Partnering Hub settings saved. Live on partnerhub.solutiontee.com." };
}

export async function updatePartnerAccount(
  partnerId: string,
  patch: { status?: "pending_approval" | "active" | "paused" | "banned"; trusted_centre?: boolean; paused_reason?: string },
): Promise<ActionResult> {
  await money();
  if (!/^[0-9a-f-]{36}$/.test(partnerId)) return { ok: false, error: "Invalid partner" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_partner_update", { p_partner: partnerId, p: patch });
  if (error) return { ok: false, error: friendlyError(error) };
  revalidatePath("/admin/partners");
  return { ok: true, message: "Partner updated." };
}

export async function adjustPartnerBalance(partnerId: string, amountNaira: number, note: string): Promise<ActionResult> {
  await money();
  if (!/^[0-9a-f-]{36}$/.test(partnerId)) return { ok: false, error: "Invalid partner" };
  if (!Number.isInteger(amountNaira) || amountNaira === 0) return { ok: false, error: "Enter a non-zero naira amount." };
  if (note.trim().length < 3) return { ok: false, error: "Give a short reason for this adjustment." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_partner_adjust", {
    p_partner: partnerId,
    p_amount_kobo: amountNaira * 100,
    p_note: note.trim(),
  });
  if (error) return { ok: false, error: friendlyError(error) };
  revalidatePath("/admin/partners");
  return { ok: true, message: `Balance adjusted by ${amountNaira > 0 ? "+" : ""}${naira(amountNaira * 100)}.` };
}

export async function fetchPartnerDetail(partnerId: string): Promise<
  ActionResult<{
    referrals: Array<{
      id: string;
      student_id: string;
      full_name: string | null;
      email: string | null;
      status: string;
      reason: string | null;
      signup_reward_kobo: number;
      created_at: string;
      qualified_at: string | null;
    }>;
    ledger: Array<{ id: string; kind: string; amount_kobo: number; note: string; created_at: string }>;
  }>
> {
  await money();
  if (!/^[0-9a-f-]{36}$/.test(partnerId)) return { ok: false, error: "Invalid partner" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_partner_detail", { p_partner: partnerId });
  if (error) return { ok: false, error: friendlyError(error) };
  return { ok: true, data: data as never };
}

export async function markPartnerWithdrawalPaidManual(withdrawalId: string, note: string): Promise<ActionResult> {
  await money();
  if (!/^[0-9a-f-]{36}$/.test(withdrawalId)) return { ok: false, error: "Invalid withdrawal" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_partner_withdrawal_manual_paid", {
    p_withdrawal: withdrawalId,
    p_note: note.trim(),
  });
  if (error) return { ok: false, error: friendlyError(error) };
  const r = (data ?? {}) as { partner_email?: string; partner_name?: string; amount_kobo?: number; bank_name?: string; account_masked?: string };
  if (r.partner_email && hasBrevo()) {
    const mail = partnerWithdrawalPaidEmail(
      String(r.partner_name ?? ""),
      naira(Number(r.amount_kobo ?? 0)),
      String(r.bank_name ?? ""),
      String(r.account_masked ?? ""),
    );
    await sendEmail({ to: r.partner_email, ...mail, from: "noreply", tags: ["partner-paid"] }).catch(() => {});
  }
  revalidatePath("/admin/partners");
  return { ok: true, message: "Marked paid and partner notified by email." };
}

export async function rejectPartnerWithdrawal(withdrawalId: string, reason: string): Promise<ActionResult> {
  await money();
  if (!/^[0-9a-f-]{36}$/.test(withdrawalId)) return { ok: false, error: "Invalid withdrawal" };
  if (reason.trim().length < 3) return { ok: false, error: "Enter a short reason for rejecting this withdrawal." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_partner_withdrawal_reject", {
    p_withdrawal: withdrawalId,
    p_reason: reason.trim(),
  });
  if (error) return { ok: false, error: friendlyError(error) };
  const r = (data ?? {}) as { partner_email?: string; partner_name?: string; amount_kobo?: number; reason?: string };
  if (r.partner_email && hasBrevo()) {
    const mail = partnerWithdrawalRejectedEmail(
      String(r.partner_name ?? ""),
      naira(Number(r.amount_kobo ?? 0)),
      String(r.reason ?? reason.trim()),
    );
    await sendEmail({ to: r.partner_email, ...mail, from: "noreply", tags: ["partner-rejected"] }).catch(() => {});
  }
  revalidatePath("/admin/partners");
  return { ok: true, message: "Withdrawal rejected and full balance returned to the partner." };
}

export async function paystackPartnerPayout(
  withdrawalId: string,
  step: "check" | "send" | "verify",
): Promise<ActionResult<{ verified_name?: string; status?: string }>> {
  await money();
  if (!/^[0-9a-f-]{36}$/.test(withdrawalId)) return { ok: false, error: "Invalid withdrawal" };
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke("paystack", {
    body: { action: `partner_payout_${step}`, withdrawal_id: withdrawalId },
  });
  if (error) {
    let msg = "Paystack did not answer. Try again.";
    try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* default */ }
    return { ok: false, error: msg };
  }
  const d = (data ?? {}) as {
    verified_name?: string;
    status?: string;
    partner_email?: string;
    partner_name?: string;
    amount_kobo?: number;
    bank_name?: string;
    account_masked?: string;
    data?: { partner_email?: string; partner_name?: string; amount_kobo?: number; bank_name?: string; account_masked?: string };
  };
  const info = d.data ?? d;
  if (d.status === "paid" && info.partner_email && hasBrevo()) {
    const mail = partnerWithdrawalPaidEmail(
      String(info.partner_name ?? ""),
      naira(Number(info.amount_kobo ?? 0)),
      String(info.bank_name ?? ""),
      String(info.account_masked ?? ""),
    );
    await sendEmail({ to: info.partner_email, ...mail, from: "noreply", tags: ["partner-paid"] }).catch(() => {});
  }
  revalidatePath("/admin/partners");
  return {
    ok: true,
    data: { verified_name: d.verified_name, status: d.status },
    message:
      step === "check"
        ? `Paystack confirms account name: ${d.verified_name}`
        : d.status === "paid"
          ? "Sent via Paystack and partner notified."
          : d.status === "failed"
            ? "Paystack transfer failed — funds returned to partner balance."
            : "Transfer initiated with Paystack. Status updates automatically when Paystack confirms.",
  };
}
