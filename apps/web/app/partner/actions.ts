"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { hasBrevo } from "@/lib/env";
import { partnerWelcomeEmail, partnerWithdrawalRequestedEmail } from "@/lib/email-templates";
import { naira } from "@/lib/money";
import { friendlyError, type ActionResult } from "@/lib/result";
import { isPartnerSubdomain } from "@/lib/partner";
import { partnerPath } from "@/lib/partner-shared";

const RegisterSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(120),
  organization_name: z.string().trim().max(120).optional().default(""),
  industry: z.enum([
    "school",
    "tutorial_class",
    "jamb_centre",
    "cybercafe",
    "teacher",
    "student_ambassador",
    "content_creator",
    "other",
    "none",
  ]),
  industry_other: z.string().trim().max(120).optional().default(""),
  heard_from: z.enum([
    "printed_letter",
    "whatsapp",
    "friend_colleague",
    "social_media",
    "search",
    "school_visit",
    "other",
  ]),
  heard_from_other: z.string().trim().max(120).optional().default(""),
  phone: z.string().trim().max(24).optional().default(""),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;

/** Completes Partnering Hub registration for the signed-in user and emails their referral code. */
export async function completePartnerRegistration(input: RegisterInput): Promise<ActionResult<{ referral_code: string; status: string }>> {
  const parsed = RegisterSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your details" };

  const supabase = await createClient();
  const { data: claimData } = await supabase.auth.getClaims();
  const email = String(claimData?.claims?.email ?? "");
  if (!claimData?.claims?.sub) return { ok: false, error: "Please log in first." };

  const { data, error } = await supabase.rpc("partner_register", { p: parsed.data });
  if (error) return { ok: false, error: friendlyError(error) };

  const res = (data ?? {}) as { ok?: boolean; already?: boolean; referral_code?: string; status?: string };
  if (!res.already && res.referral_code && email && hasBrevo()) {
    const mail = partnerWelcomeEmail(parsed.data.full_name, res.referral_code, res.status === "pending_approval");
    await sendEmail({ to: email, ...mail, from: "noreply", tags: ["partner-welcome"] }).catch(() => {});
  }

  revalidatePath("/partner/dashboard");
  return { ok: true, data: { referral_code: String(res.referral_code ?? ""), status: String(res.status ?? "active") } };
}

/** Loads Nigerian banks from the paystack Edge Function for withdrawal bank selection. */
export async function fetchNigerianBanks(): Promise<ActionResult<{ name: string; code: string }[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke("paystack", { body: { action: "banks" } });
  if (error) return { ok: false, error: "Could not load bank list right now. Try again in a moment." };
  const banks = ((data as { banks?: { name: string; code: string }[] } | null)?.banks ?? []);
  return { ok: true, data: banks };
}

/** Verifies a 10-digit Nigerian account number with Paystack and returns the real account name. */
export async function verifyPartnerBankAccount(bankCode: string, accountNumber: string): Promise<ActionResult<{ account_name: string }>> {
  const cleanAcct = accountNumber.replace(/\D/g, "");
  if (!/^[0-9]{10}$/.test(cleanAcct) || !bankCode.trim()) {
    return { ok: false, error: "Choose your bank and enter your 10-digit account number." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke("paystack", {
    body: { action: "resolve", bank_code: bankCode.trim(), account_number: cleanAcct },
  });
  if (error) {
    let msg = "We could not verify this bank account. Check the account number and bank.";
    try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* default */ }
    return { ok: false, error: msg };
  }
  const name = String((data as { account_name?: string } | null)?.account_name ?? "");
  if (!name) return { ok: false, error: "Account not found. Check your bank and account number." };
  return { ok: true, data: { account_name: name } };
}

const WithdrawSchema = z.object({
  amount_naira: z.coerce.number().int().min(100, "Enter a valid amount"),
  bank_code: z.string().trim().min(2).max(16),
  bank_name: z.string().trim().min(2).max(100),
  account_number: z.string().trim().regex(/^[0-9]{10}$/, "Enter a valid 10-digit account number"),
  account_name: z.string().trim().min(2, "Verify your bank account first").max(120),
});

/** Atomically holds balance, creates withdrawal row, and triggers automatic Paystack payout when configured. */
export async function requestPartnerWithdrawal(input: z.infer<typeof WithdrawSchema>): Promise<ActionResult<{ status: string; message: string }>> {
  const parsed = WithdrawSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your withdrawal details" };
  const v = parsed.data;
  const amountKobo = v.amount_naira * 100;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("partner_request_withdrawal", {
    p_amount_kobo: amountKobo,
    p_bank_code: v.bank_code,
    p_bank_name: v.bank_name,
    p_account_number: v.account_number,
    p_account_name: v.account_name,
  });
  if (error) return { ok: false, error: friendlyError(error) };

  const r = (data ?? {}) as {
    withdrawal_id?: string;
    payout_mode?: string;
    partner_email?: string;
    partner_name?: string;
  };
  let finalStatus = "pending";
  let msg = `Withdrawal request for ${naira(amountKobo)} submitted. Our team will process your transfer shortly.`;

  if (r.payout_mode === "paystack_auto" && r.withdrawal_id) {
    const { data: autoRes } = await supabase.functions.invoke("paystack", {
      body: { action: "partner_auto_payout", withdrawal_id: r.withdrawal_id },
    });
    const st = String((autoRes as { status?: string; queued?: boolean } | null)?.status ?? "pending");
    const queued = Boolean((autoRes as { queued?: boolean } | null)?.queued);
    finalStatus = st;
    if (st === "paid") {
      msg = `${naira(amountKobo)} has been sent to your ${v.bank_name} account!`;
    } else if (st === "processing") {
      msg = `${naira(amountKobo)} is on its way via Paystack to your ${v.bank_name} account.`;
    } else if (queued) {
      msg = `Withdrawal request for ${naira(amountKobo)} received and queued for our team to release.`;
    }
  }

  if (r.partner_email && hasBrevo()) {
    const mail = partnerWithdrawalRequestedEmail(
      String(r.partner_name ?? ""),
      naira(amountKobo),
      v.bank_name,
      `******${v.account_number.slice(-4)}`,
      r.payout_mode === "paystack_auto" && finalStatus !== "pending",
    );
    await sendEmail({ to: r.partner_email, ...mail, from: "noreply", tags: ["partner-withdrawal"] }).catch(() => {});
  }

  revalidatePath("/partner/dashboard");
  return { ok: true, data: { status: finalStatus, message: msg }, message: msg };
}

/** Signs the partner out and returns to Partner Hub home. */
export async function partnerSignOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const isSub = await isPartnerSubdomain();
  redirect(partnerPath("/", isSub));
}
