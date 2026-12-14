# Implementation Plan: SolutionTee Partnering Hub

**Spec:** [docs/superpowers/specs/2026-12-14-partnering-hub-design.md](../superpowers/specs/2026-12-14-partnering-hub-design.md)  
**Branch:** `claude/clever-gates-rdt2wx`  
**Date:** 2026-12-14

## Scope & Task Breakdown

### Task 1 — Database Schema, Triggers, RPCs, RLS & SQL Test Suite
- Apply migration `partnering_hub` via Supabase MCP `apply_migration`, then save matching timestamped SQL file to `supabase/migrations/<applied_version>_partnering_hub.sql`.
- Tables: `public.partners`, `public.partner_referrals`, `public.partner_ledger`, `public.partner_withdrawals`, seeded `app_settings.partner_hub`.
- Hooks into: `public.referral_apply`, `private.handle_new_user`, `auth.users` email verification, `public.profiles` setup, `public.device_check_in`, `public.attempts`, `private.finish_payment`, `public.pay_refunded`, `private.price`.
- Partner RPCs & 2FA-gated Admin RPCs (`am_money_admin()`).
- Regenerate `packages/shared/src/database.types.ts` via Supabase MCP `generate_typescript_types`.
- Write and run `supabase/tests/partner_hub.test.sql` inside a rollback transaction against live dev DB.

### Task 2 — Supabase Edge Functions & Auth Redirect Allow-List
- Extend `supabase/functions/paystack/index.ts` for `partner_payout_send`, `partner_payout_verify`, and `partner_auto_payout` (`pt_` prefix).
- Extend `supabase/functions/paystack-webhook/index.ts` to verify and settle `pt_` transfer webhooks via `partner_payout_result`.
- Deploy both Edge Functions via Supabase MCP and verify health.
- Add `https://partnerhub.solutiontee.com/**` to Supabase Auth `uri_allow_list`.

### Task 3 — Web Routing, Partner APIs, Actions & Brevo Emails
- Install workspace deps (`pnpm install`).
- Update `apps/web/proxy.ts` and `apps/web/next.config.ts` for `partnerhub.solutiontee.com`.
- Add Brevo partner email templates (`apps/web/lib/email-templates.ts`).
- Add `apps/web/lib/partner.ts`, `/api/partner/auth/sign-up`, `/partner/auth/callback`, `/partner/actions.ts`.

### Task 4 — Animated Public Landing Page (`partnerhub.solutiontee.com/`)
- `apps/web/app/partner/layout.tsx`, `page.tsx`, and `_components/{nav,hero,calculator,sections}.tsx`.
- Live rates & interactive earnings calculator, JAMB/WAEC/NECO strip, Who Can Partner, 3-step guide, dynamic bonus perks, FAQ, footer.

### Task 5 — Partner Auth, Onboarding & Dashboard
- `apps/web/app/partner/{login,signup,forgot,onboarding,dashboard}/page.tsx` + client UIs.
- Email/password + Brevo OTP, Google Sign-In, industry + heard-from capture, printable/shareable code card, live withdrawal progress bar + Paystack bank verification, daily min/max cap UI, students/ledger/withdrawals tabs.

### Task 6 — Admin Console (`admin.solutiontee.com/admin/partners`)
- Add `Partnering Hub` to `apps/web/components/admin/{nav.ts,icon.tsx}`.
- Build `apps/web/app/admin/(console)/partners/{page.tsx,actions.ts,partners-ui.tsx}` with 4 tabs: Withdrawals, Partners Directory (Trusted Centre / status / adjustments), Settings & Mini-Features, Attribution & Ledger.

### Task 7 — Verification, Vercel Domain Attachment, Docs & Final Review
- Run `npx tsc --noEmit`, `npm run lint`, `npm run build` in `apps/web`.
- Smoke-test rendered routes locally via dev/production server and inspect HTML/UI.
- Attach `partnerhub.solutiontee.com` domain to Vercel project `solutiontee-cbt` (without triggering production deploy until owner replies `"deploy"`).
- Update `docs/DECISIONS.md` (`D-187`) and `docs/SETUP.md`.
- Run whole-branch self-review and commit cleanly.

## Risks & Mitigations
- **Double withdrawal race condition:** Mitigated by `SELECT ... FROM public.partners WHERE user_id = ... FOR UPDATE` inside `partner_request_withdrawal` before computing ledger balance and inserting `withdrawal_hold`.
- **Retroactive rate changes:** Locked `signup_reward_kobo` on `partner_referrals` and immutable ledger rows ensure changing admin rates only affects future rewards.
- **Breaking existing student referrals or checkout:** `referral_apply`, `handle_new_user`, and `price` fall back cleanly to existing student referral logic and are tested in `supabase/tests/partner_hub.test.sql`.
- **Paystack transfer failure / low balance in auto mode:** Safely leaves withdrawal in `pending` (or refunds ledger on `failed`/`reversed` webhook) — never loses partner funds.
