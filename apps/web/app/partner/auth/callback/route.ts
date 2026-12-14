import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { partnerPath } from "@/lib/partner-shared";

/**
 * OAuth PKCE callback for Partnering Hub Google Sign-In.
 * Exchanges the code for a Supabase session cookie, then routes existing partners to /dashboard
 * and new accounts to /onboarding to pick their industry and how they heard about SolutionTee.
 */
export async function GET(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const isSub = host.startsWith("partnerhub.");
  const url = request.nextUrl;
  const code = url.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL(partnerPath("/login?error=oauth", isSub), request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL(partnerPath("/login?error=oauth", isSub), request.url));
  }

  const { data } = await supabase.rpc("partner_dashboard");
  const registered = Boolean((data as { registered?: boolean } | null)?.registered);
  const dest = registered ? partnerPath("/dashboard", isSub) : partnerPath("/onboarding", isSub);
  return NextResponse.redirect(new URL(dest, request.url));
}
