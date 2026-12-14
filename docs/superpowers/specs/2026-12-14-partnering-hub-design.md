# SolutionTee Partnering Hub — Design Document

**Date:** 2026-12-14  
**Branch:** `claude/clever-gates-rdt2wx`  
**Decision ID (planned):** `D-187`  
**Status:** Draft — awaiting owner approval before implementation planning

---

## 1. Intent & Why

SolutionTee CBT wants a repeatable grassroots acquisition engine to bring JAMB, WAEC, and NECO students onto the platform. The marketing motion starts offline and direct: SolutionTee sends printed letters (and direct outreach) to **schools, tutorial classes, JAMB/CBT centres, cybercafés, teachers, student ambassadors, and educators**, inviting them to `https://partnerhub.solutiontee.com`.

Visitors read how the partnership works, sign up in under two minutes, receive a unique referral code immediately, share it with students, watch sign-ups and naira earnings accumulate in real time, and withdraw earnings to any Nigerian bank account once they hit the admin-configured minimum threshold.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **High-craft, animated public landing page** at `partnerhub.solutiontee.com` following SolutionTee's exact design system (`#0B1F44` navy, `#2563B3` blue, `#F2B233` gold, `Plus Jakarta Sans`, Motion animations, real `/brand` logos, 60 fps on Nigerian Android phones, respects reduced motion).
2. **Frictionless partner onboarding:** Email + password (Brevo 6-digit OTP verification) and **Continue with Google**, capturing Name, optional Organization/Centre Name, Industry (`School`, `Tutorial Class`, `JAMB Centre`, `Cybercafé / CBT Centre`, `Teacher / Educator`, `Student Ambassador`, `Content Creator`, `Other`, `None of these`), and Acquisition Source ("How did you hear about us?").
3. **Zero mobile app update required to start referring:** Partner referral codes strictly match the existing mobile app regex `^[A-Z]{2,20}-[A-Z0-9]{4}$` so students on the already-published Google Play, website APK, and Windows apps can enter partner codes immediately.
4. **Live Partner Dashboard:** Copy/share referral code, WhatsApp share template, printable code card, live student sign-ups (pending/qualified/blocked), transparent earnings ledger, withdrawal progress bar, bank account verification (Paystack), and withdrawal history.
5. **Full Admin Control in `admin.solutiontee.com`:**
   - Per-qualified-student reward (₦).
   - Configurable qualification rule (*Verified sign-up*, *Completed profile*, or *1 finished practice test*), plus per-partner **Trusted Centre** override for schools/JAMB labs using shared devices.
   - Daily withdrawal minimum & maximum per partner (Africa/Lagos day).
   - Three payout modes: **Manual**, **Paystack — 1-click Admin approve**, and **Paystack — Instant auto-pay**.
   - Toggleable Mini-Feature 1: **Premium Student Referral Commission** (Fixed ₦ or % of plan price; first purchase only or every renewal).
   - Toggleable Mini-Feature 2: **Referred Student Premium Discount** (e.g. 10% off Premium; first purchase only or every renewal).
   - Partner directory, approval/pause/ban controls, withdrawal queue, and marketing attribution analytics (industry & how-they-heard breakdown).
6. **Bank-grade accounting & security:** Double-entry kobo ledger, row-locked atomic withdrawals, idempotent rewards and Paystack transfer webhooks, strict Postgres RLS, and 2FA-gated admin controls.

### Non-Goals
* Building a separate native mobile app for partners (Partner Hub is a fast, mobile-first web app on `partnerhub.solutiontee.com`).
* Supporting Google Play Billing price overrides for percentage student discounts (Google controls in-app Play pricing; percentage discounts apply automatically on Paystack web & direct APK checkouts; Premium **commissions** still credit partners for **both** Paystack and Google Play purchases).
* Multi-tier MLM / sub-affiliate chains (partners earn strictly on students they directly refer).

### Anti-Goals (Failure Conditions)
* **Cash drain from fake accounts:** Never pay automatic cash for duplicate-device or unverified spam accounts unless explicitly configured by admin or marked Trusted Centre.
* **Double withdrawals or lost funds:** Two rapid clicks on Withdraw must never overdraw a partner's balance; a failed/reversed Paystack transfer must always refund the partner's ledger automatically.
* **Breaking existing student referrals or live sites:** `cbt.solutiontee.com`, `admin.solutiontee.com`, and student-to-student `referrals` must continue working identically.
* **Leaking student PII:** External partners must never see students' full email addresses or phone numbers.

---

## 3. Architectural Approaches Considered

| Approach | Summary | Trade-offs |
| :--- | :--- | :--- |
| **Approach 1: Inside existing `apps/web` + dedicated Partner tables in Supabase *(Selected)*** | Serve `partnerhub.solutiontee.com` from the existing `solutiontee-cbt` Vercel project via `apps/web/proxy.ts` alongside `cbt.` and `admin.`. Add dedicated `partners`, `partner_referrals`, `partner_ledger`, and `partner_withdrawals` tables + extend existing `paystack` & `paystack-webhook` Edge Functions. | **Pros:** Zero extra hosting cost, single deploy, shared design tokens/brand/Brevo/Supabase SSR helpers, clean financial isolation from student referrals, zero mobile app update needed. **Cons:** Partner Hub shares the `apps/web` deployment cadence (deployed on owner's `"deploy"` command). |
| **Approach 2: Separate Next.js app (`apps/partner-hub`) & second Vercel project** | Build a standalone Next.js app deployed separately to `partnerhub.solutiontee.com`. | Independent deploys, but duplicates design tokens, shadcn UI, Brevo templates, Supabase SSR setup, and 30+ Vercel secrets; higher maintenance drift. |
| **Approach 3: Stretch existing `referrals` & `prize_claims` tables** | Reuse student referral and challenge prize tables for partners. | Slightly fewer tables upfront, but entangles student 5%-per-friend discounts with real cash accounting, daily limits, refunds, and Trusted Centre rules. |

**Decision:** Owner selected **Approach 1**.

---

## 4. Architecture & Data Model

### 4.1 Multi-Host Routing (`apps/web/proxy.ts` & `next.config.ts`)
* Attach `partnerhub.solutiontee.com` to Vercel project `solutiontee-cbt` (owner adds 1 DNS `CNAME` record: `partnerhub` → `cname.vercel-dns.com`).
* Add `https://partnerhub.solutiontee.com/**` to Supabase Auth `uri_allow_list` (no Google Cloud Console changes needed since Supabase handles `/auth/v1/callback`).
* In `proxy.ts`, when `host.startsWith("partnerhub.")`:
  * `/` rewrites to `/partner` (public landing page).
  * `/login`, `/signup`, `/forgot`, `/onboarding`, `/dashboard`, `/auth/callback` rewrite cleanly to `/partner/...` so external URLs remain crisp (`partnerhub.solutiontee.com/dashboard`, `partnerhub.solutiontee.com/signup`).
  * `/admin*` redirects to `https://admin.solutiontee.com`.
  * `/partner/dashboard*` and `/partner/onboarding*` refresh the Supabase SSR session cookie and verify `supabase.auth.getClaims()` server-side, redirecting signed-out visitors to `/login`.
* On `admin.solutiontee.com`, `/partner*` redirects to `https://partnerhub.solutiontee.com`.
* `next.config.ts` adds strict security headers (`CSP`, `X-Frame-Options: DENY`, `HSTS`) on `/partner*`, with `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow` on `/partner/dashboard`, `/partner/onboarding`, and `/partner/auth/*`.

### 4.2 Database Schema (Supabase Postgres + RLS)

All monetary amounts are stored in **integer/bigint kobo** (`100 kobo = ₦1`), matching `public.payments`.

1. **`app_settings` key: `'partner_hub'`** (public read subset via RPC for landing page; full write by `super_admin`/`admin` with 2FA):
   ```json
   {
     "enabled": true,
     "require_approval": false,
     "show_rates_public": true,
     "per_student_kobo": 10000,
     "qualify_on": "first_test",
     "min_withdrawal_kobo": 200000,
     "max_daily_withdrawal_kobo": 5000000,
     "payout_mode": "manual",
     "premium_commission": {
       "enabled": false,
       "mode": "percent",
       "value": 10,
       "scope": "first_only"
     },
     "student_discount": {
       "enabled": false,
       "pct": 10,
       "scope": "first_only"
     }
   }
   ```
   *(Starter defaults are our call; all values are immediately configurable in Admin → Partners → Settings before launch.)*

2. **`public.partners`**
   * `user_id uuid primary key references auth.users(id) on delete cascade`
   * `full_name text not null`
   * `email text not null`
   * `organization_name text` (optional, e.g. school or tutorial centre name)
   * `industry text not null` (`school` | `tutorial_class` | `jamb_centre` | `cybercafe` | `teacher` | `student_ambassador` | `content_creator` | `other` | `none`)
   * `industry_other text` (optional short detail)
   * `heard_from text not null` (`printed_letter` | `whatsapp` | `friend_colleague` | `social_media` | `search` | `school_visit` | `other`)
   * `heard_from_other text`
   * `phone text` (optional contact number)
   * `referral_code text unique not null` (strictly `^[A-Z]{2,12}-[A-Z0-9]{4}$`, guaranteed unique across both `partners.referral_code` and `profiles.referral_code`)
   * `status text not null default 'active'` (`pending_approval` | `active` | `paused` | `banned`)
   * `trusted_centre boolean not null default false` (when true, skips unique-device check for students using shared school/JAMB lab devices)
   * `bank_code text`, `bank_name text`, `account_number text`, `account_name text`, `recipient_code text`, `bank_verified_at timestamptz`
   * `created_at timestamptz`, `updated_at timestamptz`, `paused_reason text`

3. **`public.partner_referrals`**
   * `id uuid primary key default gen_random_uuid()`
   * `partner_id uuid not null references public.partners(user_id) on delete cascade`
   * `student_id uuid unique not null references auth.users(id) on delete cascade`
   * `code text not null`
   * `status text not null default 'pending'` (`pending` | `qualified` | `blocked`)
   * `reason text` (human-readable pending/blocked reason)
   * `signup_reward_kobo integer not null default 0` (locked when qualified)
   * `qualified_at timestamptz`, `created_at timestamptz not null default now()`
   * Indexes on `(partner_id, created_at desc)` and `(partner_id, status)`.

4. **`public.partner_ledger`** *(append-only immutable accounting ledger)*
   * `id uuid primary key default gen_random_uuid()`
   * `partner_id uuid not null references public.partners(user_id) on delete cascade`
   * `kind text not null` (`signup_reward` | `premium_commission` | `commission_reversal` | `withdrawal_hold` | `withdrawal_refund` | `admin_adjustment`)
   * `amount_kobo bigint not null` (positive for credits, negative for debits/holds)
   * `idempotency_key text unique not null` (e.g. `signup:<referral_id>`, `prem:<payment_id>`, `rev:<payment_id>`, `wd:<withdrawal_id>`, `wdref:<withdrawal_id>`)
   * `referral_id uuid references public.partner_referrals(id)`
   * `payment_id uuid references public.payments(id)`
   * `withdrawal_id uuid references public.partner_withdrawals(id)`
   * `note text not null`
   * `created_by uuid references auth.users(id)`
   * `created_at timestamptz not null default now()`

5. **`public.partner_withdrawals`**
   * `id uuid primary key default gen_random_uuid()`
   * `partner_id uuid not null references public.partners(user_id) on delete cascade`
   * `amount_kobo bigint not null check (amount_kobo > 0)`
   * `status text not null default 'pending'` (`pending` | `processing` | `paid` | `failed` | `rejected`)
   * `payout_mode text not null` (`manual` | `paystack_approve` | `paystack_auto`)
   * `bank_code text not null`, `bank_name text not null`, `account_number text not null`, `account_name text not null`, `recipient_code text`
   * `payout_ref text unique` (`pt_<20 hex>` for Paystack transfers)
   * `transfer_code text`
   * `admin_note text`, `fail_reason text`
   * `processed_by uuid references auth.users(id)`
   * `lagos_day date not null` (Lagos calendar date for fast daily cap summation)
   * `created_at timestamptz not null default now()`, `paid_at timestamptz`, `updated_at timestamptz not null default now()`

### 4.3 Integration with Existing Student Referral, Checkout & Payment Flows

1. **Referral Code Entry (`referral_apply(p_code)` & `private.handle_new_user()`):**
   * Reject if student already has a row in `public.referrals` OR `public.partner_referrals` (one referrer per student).
   * Check `public.partners` first: if code matches an `active` partner (and `partner_hub.enabled = true`, and `partner.user_id <> student_id`), insert into `public.partner_referrals` and run `private.partner_referral_check(student_id)`.
   * Otherwise fall back unchanged to `public.profiles.referral_code` (existing student referrals).
2. **Qualification Triggers (`private.partner_referral_check(p_student)`):**
   * Invoked on `auth.users` email confirmation, `profiles` setup update, `device_check_in`, `attempts` submission, and `finish_payment`.
   * Checks bans → checks `qualify_on` requirement (`verified_signup` / `profile_complete` / `first_test`) → checks device uniqueness via `private.phone_ok(p_student)` and no shared device with partner **unless** `partners.trusted_centre = true`.
   * When qualified: locks `status = 'qualified'`, records `signup_reward_kobo`, and inserts idempotent `signup_reward` row in `partner_ledger`.
3. **Premium Commission (Mini-Feature 1):**
   * Inside `private.finish_payment()` (covers **both** Paystack and Google Play real-money Premium plan purchases where `plan_id IS NOT NULL` and `amount_kobo > 0`):
     * If student has a non-blocked `partner_referrals` row, automatically qualifies a `pending` referral (if not banned) since they are a real paying customer.
     * If `premium_commission.enabled = true` and `scope` allows (`first_only` = first paid plan payment; `every_payment` = all), computes commission (`fixed` kobo or `round((list_kobo - discount_kobo) * pct / 100.0)` — net plan price excluding Paystack processing fee) and inserts idempotent `premium_commission` row into `partner_ledger`.
   * Inside `public.pay_refunded()`: if a refunded payment had a `premium_commission`, posts an idempotent `commission_reversal` debit.
4. **Student Referral Discount (Mini-Feature 2):**
   * Inside `private.price(p_uid, p_plan, p_code)`:
     * When no manual promo code is supplied and `student_discount.enabled = true`, checks if `p_uid` has a non-blocked `partner_referrals` row and qualifies under `scope` (`first_only` vs `every_payment`).
     * Computes `student_discount.pct`% off `p_plan.price_kobo`. If the student also has earned student-invite discount, automatically applies whichever discount is **higher** (no accidental stacking past 100%).
     * Returns clear label `"<pct>% off — Partner referral discount"`, which automatically displays in the existing mobile app and `cbt.solutiontee.com/pay`.
5. **Withdrawals & Paystack Transfers:**
   * `public.partner_request_withdrawal(p_amount_kobo, p_bank_code, p_bank_name, p_account_number, p_account_name)`:
     * Acquires `SELECT ... FROM public.partners WHERE user_id = auth.uid() FOR UPDATE`.
     * Verifies partner is `active` and not banned.
     * Checks `p_amount_kobo >= min_withdrawal_kobo`, `p_amount_kobo <= available_balance`, and `(today_lagos_withdrawn + p_amount_kobo) <= max_daily_withdrawal_kobo` (counting `pending`, `processing`, and `paid` withdrawals today in `Africa/Lagos`).
     * Saves/updates verified bank details on `partners`, inserts `partner_withdrawals` row, and atomically inserts negative `withdrawal_hold` row in `partner_ledger`.
   * Edge Function `paystack`:
     * Adds `partner_payout_send` (admin 2FA, or internal server-verified call for `paystack_auto`) and `partner_payout_verify`, creating Paystack transfer recipient + initiating transfer with reference `pt_<20 hex>`.
     * In `paystack_auto` mode, if `paystack_payouts` global flag is off, or Paystack balance is insufficient, or Transfer OTP is enabled, the withdrawal gracefully stays in `pending` status for admin follow-up (never loses funds or double-pays).
   * Edge Function `paystack-webhook`:
     * Handles `transfer.success`, `transfer.failed`, and `transfer.reversed` for `pt_` references via `/transfer/verify/<ref>` → RPC `partner_payout_result`. Failed/reversed transfers atomically credit back `withdrawal_refund` to `partner_ledger`.

---

## 5. UI & Experience Sketch

### 5.1 Public Landing Page (`partnerhub.solutiontee.com/`)
* **Theme & Motion:** Matches `cbt.solutiontee.com` (`#06132B` hero canvas with subtle grid + radial navy/gold glows, `#F2B233` primary CTAs with navy `#0B1F44` text, clean white/slate content bands, `Plus Jakarta Sans`, Phosphor icons, Motion `Reveal` & `CountUp`, `useReducedMotion`).
* **Sections:**
  1. **Navbar:** Real `/brand/favicon.svg` + `SolutionTee Partnering Hub` · Links (*How it works*, *Calculator*, *Who can join*, *FAQ*) · **Log in** + gold **Become a Partner** CTA.
  2. **Hero:** Staggered word reveal headline + value prop for schools, tutorial classes & JAMB centres + primary **Become a Partner** / **Log in** CTAs + right-side animated Partner Dashboard preview widget (showing sample code `BRIGHT-7K4M`, live earnings counter, qualified students badge, bank payout chip).
  3. **Exam & Trust Strip:** Real `/brand/exam-bodies/{jamb,waec,neco}.png` logos + live platform counters (questions, subjects, study notes).
  4. **Interactive Earnings Calculator:** Live rates fetched from `app_settings.partner_hub` (hidden gracefully if admin turns off `show_rates_public`). Slider for students referred (10–1,000) + Premium upgrade estimate slider (shown when Premium commission is enabled) → real-time naira payout estimate.
  5. **Who Can Partner:** Staggered cards for Schools, Tutorial Classes, JAMB/CBT Centres, Cybercafés, Teachers & Ambassadors.
  6. **How It Works (3 Steps):** Sign up → Share your code → Earn & withdraw to your bank.
  7. **Bonus Perks Band:** Dynamically surfaces enabled mini-features (Premium commission + student discount) so the landing page never contradicts Admin settings.
  8. **FAQ + Final Gold CTA + Footer** (with the required JAMB/WAEC/NECO independence disclaimer).

### 5.2 Auth & Onboarding (`/signup`, `/login`, `/onboarding`, `/forgot`)
* Mobile-first clean cards on navy-tinted background with SolutionTee mark.
* **Continue with Google** button (official Google `G` asset from `assets/third_party` / web static) + divider + **Email & Password** form with inline fields for Full Name, optional Centre/School Name, Industry, and "How did you hear about us?" → Brevo 6-digit email verification code screen.
* Google sign-ups land on `/onboarding` (30-second single card) to pick Industry and "How did you hear about us?" and receive their instant referral code.

### 5.3 Partner Dashboard (`/dashboard`)
* Clean top bar with SolutionTee Partnering Hub brand, light/dark toggle, and partner profile menu.
* **Status Banner** (shown only if `pending_approval`, `paused`, or `banned`).
* **Referral Code Spotlight Card:** Bold monospace code (`PREFIX-XXXX`), **Copy Code**, **Share on WhatsApp** (pre-filled invite message with download link & student discount mention if ON), and **Printable Code Card** modal/download (SVG/PNG poster schools can print or share on WhatsApp Status).
* **4 KPI Cards:** Available Balance, Total Earned, Qualified Students *(with Pending badge)*, and Premium Commissions *(when enabled)*.
* **Withdrawal Panel:**
  * Progress bar toward `min_withdrawal_kobo` (e.g. `₦1,400 / ₦2,000 to unlock withdrawal`).
  * Once `available_balance >= min_withdrawal_kobo`, **Withdraw Funds** opens a clean drawer/modal: pick Nigerian bank → enter 10-digit account number → live Paystack account-name confirmation → enter amount (showing remaining daily cap) → confirm!
  * Shows clearly whether payouts are processed automatically via Paystack or reviewed by our team.
* **Tabbed Activity View:**
  1. **Referred Students:** Privacy-masked student name & email, date joined, status badge + pending reason, earned amount, Premium badge.
  2. **Earnings Ledger:** Every credit/debit/reversal with timestamp & plain-English description.
  3. **Withdrawals:** Request date, amount, masked account (`****1234`), bank name, status (`Pending`, `Processing`, `Paid`, `Failed — refunded`).

### 5.4 Admin Console (`admin.solutiontee.com/admin/partners`)
* Added under the **Money** group in Admin navigation (`super_admin` and `admin` with 2FA).
* **4 Tabs:**
  1. **Overview & Withdrawals:** Summary KPIs + withdrawal queue (*Check account*, *Pay via Paystack*, *Mark paid manually*, *Reject & refund*).
  2. **Partners:** Searchable/filterable directory by industry, heard-from, status; per-partner **Trusted Centre** toggle, Approve/Pause/Ban, view referrals/ledger, manual adjustment with reason.
  3. **Settings:** Master switch, require approval switch, public calculator toggle, ₦ per qualified student, qualification rule, min withdrawal, daily max withdrawal, payout mode (3 options), **Mini-Feature 1: Premium Commission** toggle + config, **Mini-Feature 2: Student Discount** toggle + config.
  4. **Attribution & Ledger:** Breakdown by industry & acquisition channel (measuring printed letter ROI) + recent ledger audit feed.

---

## 6. Calls Made by the Builder (Explicit Defaults for Owner Check)

1. **Student Privacy:** Partner dashboards display masked student names/emails (e.g. `Chinedu A.`, `ch***@gmail.com`) rather than full emails, protecting student/minor data. Admins still see full details.
2. **Paying Students Auto-Qualify:** If a referred student with status `pending` buys Premium with real money, they automatically qualify (unless banned) so the partner gets both the signup reward and Premium commission (if enabled).
3. **Google Play Commissions:** Premium commissions credit partners for **both** Paystack and Google Play purchases (calculated on net plan price excluding Paystack processing fees).
4. **Student Discount Precedence:** When Student Discount is ON and no manual promo code is typed, the student automatically gets the higher of their Partner Discount or any student-invite discount (never accidentally stacking above 100%). Manual promo codes still work normally.
5. **Initial Seeded Settings:** Starter values in Admin Settings default to `₦100` per qualified student, `qualify_on = first_test`, `₦2,000` min withdrawal, `₦50,000` daily max, `payout_mode = manual`, and both mini-features OFF until you toggle them ON in `admin.solutiontee.com/admin/partners` and set your exact real naira figures.
6. **Emails:** Reuse Brevo transactional templates for partner verification OTP, partner welcome (including their referral code), withdrawal confirmation, and payout completion/rejection.

---

## 7. Verification & Rollout Plan (High-Level)

* **Database:** Apply migration via Supabase MCP `apply_migration`, save matching timestamped SQL file in `supabase/migrations/`, regenerate TypeScript types in `packages/shared/src/database.types.ts`, and run a dedicated rollback-wrapped SQL test suite `supabase/tests/partner_hub.test.sql` (RLS isolation, dual referral lookup, qualification rules, Trusted Centre override, Premium commission + refund clawback, student discount math, atomic double-withdrawal guard, daily cap enforcement).
* **Edge Functions:** Deploy updated `paystack` and `paystack-webhook` Edge Functions and verify health + signature/transfer handling.
* **Web Checks:** `npx tsc --noEmit`, `npm run lint`, and `npm run build` in `apps/web`, plus live headless/browser verification of `partnerhub` landing, auth, dashboard, and admin pages.
* **Infrastructure:** Attach `partnerhub.solutiontee.com` on Vercel project `solutiontee-cbt`, add `https://partnerhub.solutiontee.com/**` to Supabase Auth redirect allow-list, provide the 1-line DNS `CNAME` record for the owner, and deploy to Vercel production only upon owner's `"deploy"` approval.
