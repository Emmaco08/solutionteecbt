import { z } from "zod";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/server";
import { env, hasBrevo, hasServiceKey } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { partnerSignupCodeEmail } from "@/lib/email-templates";
import { allowSend, clientIp, json, EMAIL_RULE, PASSWORD_RULE } from "@/lib/auth-email";

const Body = z.object({
  email: z.string().trim().toLowerCase().regex(EMAIL_RULE, "Enter a valid email address").max(254),
  password: z.string().regex(PASSWORD_RULE, "Use at least 8 characters with letters and numbers"),
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
});

/**
 * POST /api/partner/auth/sign-up { email, password, fullName }
 * Creates an unconfirmed auth user and sends a Brevo 6-digit verification code for Partnering Hub.
 */
export async function POST(req: Request) {
  if (!hasServiceKey() || !hasBrevo()) return json({ error: "Sign-up is not available right now." }, 503);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Check the form" }, 400);
  const { email, password, fullName } = parsed.data;

  const svc = await createServiceClient();
  const { data: status } = await svc.rpc("auth_user_status", { p_email: email });
  if (status === "confirmed") {
    return json({ error: "This email already has a SolutionTee account. Log in to activate your Partner Hub dashboard." }, 409);
  }
  if (status === "unconfirmed") {
    const probe = await createPlainClient(env.supabaseUrl, env.supabasePublishableKey, { auth: { persistSession: false } })
      .auth.signInWithPassword({ email, password });
    if (!/not confirmed/i.test(probe.error?.message ?? "")) {
      return json({ error: "This email is waiting to be confirmed. Use the same password as before." }, 409);
    }
  }

  const gate = await allowSend("signup", email, clientIp(req));
  if (!gate.ok) return json({ error: gate.error }, gate.status);

  const { data, error } = await svc.auth.admin.generateLink({
    type: "signup",
    email,
    password,
    options: { data: { full_name: fullName, partner_signup: true, terms_accepted_at: new Date().toISOString() } },
  });
  if (error) {
    if (/already been registered|already exists/i.test(error.message)) {
      return json({ error: "This email already has an account. Log in instead." }, 409);
    }
    return json({ error: "We could not create your account. Try again." }, 400);
  }
  const code = data.properties.email_otp;
  const mail = partnerSignupCodeEmail(fullName, code);
  const sent = await sendEmail({ to: email, ...mail, from: "noreply", tags: ["partner-signup-code"] });
  if (!sent.ok) return json({ error: "We could not send your code. Try again in a minute." }, 502);
  return json({ ok: true, codeLength: code.length, message: `We sent a ${code.length}-digit verification code to ${email}.` });
}
