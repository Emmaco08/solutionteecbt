-- SolutionTee Partnering Hub (D-187):
-- Dedicated partner accounts, referral tracking (compatible with existing PREFIX-XXXX app regex),
-- immutable double-entry kobo ledger, atomic withdrawals with daily Lagos min/max caps,
-- Paystack & manual payout lifecycle, Premium commissions + refund clawback, and student discounts.

-- 1. Seed default admin-controlled settings (editable in admin.solutiontee.com/admin/partners)
insert into public.app_settings (key, value, description, is_public)
values (
  'partner_hub',
  jsonb_build_object(
    'enabled', true,
    'require_approval', false,
    'show_rates_public', true,
    'per_student_kobo', 10000,
    'qualify_on', 'first_test',
    'min_withdrawal_kobo', 200000,
    'max_daily_withdrawal_kobo', 5000000,
    'payout_mode', 'manual',
    'premium_commission', jsonb_build_object('enabled', false, 'mode', 'percent', 'value', 10, 'scope', 'first_only'),
    'student_discount', jsonb_build_object('enabled', false, 'pct', 10, 'scope', 'first_only')
  ),
  'SolutionTee Partnering Hub rates, qualification rules, withdrawal limits and optional mini-features.',
  false
)
on conflict (key) do nothing;

-- 2. Tables
create table if not exists public.partners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  organization_name text,
  industry text not null check (industry in (
    'school', 'tutorial_class', 'jamb_centre', 'cybercafe',
    'teacher', 'student_ambassador', 'content_creator', 'other', 'none'
  )),
  industry_other text,
  heard_from text not null check (heard_from in (
    'printed_letter', 'whatsapp', 'friend_colleague', 'social_media',
    'search', 'school_visit', 'other'
  )),
  heard_from_other text,
  phone text,
  referral_code text unique not null check (referral_code ~ '^[A-Z]{2,20}-[A-Z0-9]{4}$'),
  status text not null default 'active' check (status in ('pending_approval', 'active', 'paused', 'banned')),
  trusted_centre boolean not null default false,
  paused_reason text,
  bank_code text,
  bank_name text,
  account_number text,
  account_name text,
  recipient_code text,
  bank_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists partners_status_idx on public.partners (status);
create index if not exists partners_industry_idx on public.partners (industry);
create index if not exists partners_heard_from_idx on public.partners (heard_from);

create table if not exists public.partner_referrals (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(user_id) on delete cascade,
  student_id uuid unique not null references auth.users(id) on delete cascade,
  code text not null,
  status text not null default 'pending' check (status in ('pending', 'qualified', 'blocked')),
  reason text,
  signup_reward_kobo integer not null default 0 check (signup_reward_kobo >= 0),
  qualified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists partner_referrals_partner_created_idx on public.partner_referrals (partner_id, created_at desc);
create index if not exists partner_referrals_partner_status_idx on public.partner_referrals (partner_id, status);

create table if not exists public.partner_withdrawals (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(user_id) on delete cascade,
  amount_kobo bigint not null check (amount_kobo > 0),
  status text not null default 'pending' check (status in ('pending', 'processing', 'paid', 'failed', 'rejected')),
  payout_mode text not null check (payout_mode in ('manual', 'paystack_approve', 'paystack_auto')),
  bank_code text not null,
  bank_name text not null,
  account_number text not null,
  account_name text not null,
  recipient_code text,
  payout_ref text unique,
  transfer_code text,
  admin_note text,
  fail_reason text,
  processed_by uuid references auth.users(id),
  lagos_day date not null default ((now() at time zone 'Africa/Lagos')::date),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists partner_withdrawals_partner_day_idx on public.partner_withdrawals (partner_id, lagos_day);
create index if not exists partner_withdrawals_status_created_idx on public.partner_withdrawals (status, created_at desc);

create table if not exists public.partner_ledger (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(user_id) on delete cascade,
  kind text not null check (kind in (
    'signup_reward', 'premium_commission', 'commission_reversal',
    'withdrawal_hold', 'withdrawal_refund', 'admin_adjustment'
  )),
  amount_kobo bigint not null,
  idempotency_key text unique not null,
  referral_id uuid references public.partner_referrals(id) on delete set null,
  payment_id uuid references public.payments(id) on delete set null,
  withdrawal_id uuid references public.partner_withdrawals(id) on delete set null,
  note text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists partner_ledger_partner_created_idx on public.partner_ledger (partner_id, created_at desc);
create index if not exists partner_ledger_referral_idx on public.partner_ledger (referral_id) where referral_id is not null;
create index if not exists partner_ledger_payment_idx on public.partner_ledger (payment_id) where payment_id is not null;

-- Touch updated_at triggers
drop trigger if exists partners_touch on public.partners;
create trigger partners_touch before update on public.partners
for each row execute function private.touch_updated_at();

drop trigger if exists partner_withdrawals_touch on public.partner_withdrawals;
create trigger partner_withdrawals_touch before update on public.partner_withdrawals
for each row execute function private.touch_updated_at();

-- 3. Row Level Security (single SELECT policy per table to avoid overlapping permissive policy overhead)
alter table public.partners enable row level security;
alter table public.partner_referrals enable row level security;
alter table public.partner_withdrawals enable row level security;
alter table public.partner_ledger enable row level security;

drop policy if exists "partners select own or admin" on public.partners;
create policy "partners select own or admin" on public.partners
  for select to authenticated
  using (user_id = (select auth.uid()) or public.am_money_admin());

drop policy if exists "partner_referrals select own or admin" on public.partner_referrals;
create policy "partner_referrals select own or admin" on public.partner_referrals
  for select to authenticated
  using (partner_id = (select auth.uid()) or student_id = (select auth.uid()) or public.am_money_admin());

drop policy if exists "partner_withdrawals select own or admin" on public.partner_withdrawals;
create policy "partner_withdrawals select own or admin" on public.partner_withdrawals
  for select to authenticated
  using (partner_id = (select auth.uid()) or public.am_money_admin());

drop policy if exists "partner_ledger select own or admin" on public.partner_ledger;
create policy "partner_ledger select own or admin" on public.partner_ledger
  for select to authenticated
  using (partner_id = (select auth.uid()) or public.am_money_admin());

-- 4. Private helpers
create or replace function private.partner_settings()
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce(
    (select value from public.app_settings where key = 'partner_hub'),
    jsonb_build_object(
      'enabled', true,
      'require_approval', false,
      'show_rates_public', true,
      'per_student_kobo', 10000,
      'qualify_on', 'first_test',
      'min_withdrawal_kobo', 200000,
      'max_daily_withdrawal_kobo', 5000000,
      'payout_mode', 'manual',
      'premium_commission', jsonb_build_object('enabled', false, 'mode', 'percent', 'value', 10, 'scope', 'first_only'),
      'student_discount', jsonb_build_object('enabled', false, 'pct', 10, 'scope', 'first_only')
    )
  );
$$;

create or replace function private.partner_balance(p_partner uuid)
returns bigint
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce(sum(amount_kobo), 0)::bigint
  from public.partner_ledger
  where partner_id = p_partner;
$$;

create or replace function private.partner_gen_code(p_seed text)
returns text
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_prefix text;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix text;
  v_code text;
  v_bytes bytea;
  i int;
  v_try int := 0;
begin
  v_prefix := upper(regexp_replace(coalesce(split_part(trim(p_seed), ' ', 1), ''), '[^A-Za-z]', '', 'g'));
  if length(v_prefix) < 2 then
    v_prefix := 'PARTNER';
  else
    v_prefix := left(v_prefix, 8);
  end if;
  loop
    v_try := v_try + 1;
    v_bytes := extensions.gen_random_bytes(4);
    v_suffix := '';
    for i in 0..3 loop
      v_suffix := v_suffix || substr(v_chars, (get_byte(v_bytes, i) % length(v_chars)) + 1, 1);
    end loop;
    v_code := v_prefix || '-' || v_suffix;
    exit when not exists (select 1 from public.partners where referral_code = v_code)
          and not exists (select 1 from public.profiles where referral_code = v_code);
    if v_try > 30 then
      v_prefix := 'ST';
    end if;
  end loop;
  return v_code;
end;
$$;

-- Internal helper: finalize qualification of a pending partner referral and credit signup reward
create or replace function private.partner_qualify_referral(p_referral_id uuid, p_note text default 'Qualified student sign-up')
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  r public.partner_referrals;
  s jsonb := private.partner_settings();
  v_reward integer;
begin
  select * into r from public.partner_referrals where id = p_referral_id and status = 'pending' for update;
  if not found then return; end if;
  v_reward := greatest(coalesce((s ->> 'per_student_kobo')::integer, 0), 0);
  update public.partner_referrals
  set status = 'qualified', qualified_at = now(), signup_reward_kobo = v_reward, reason = null
  where id = r.id;
  if v_reward > 0 then
    insert into public.partner_ledger (partner_id, kind, amount_kobo, idempotency_key, referral_id, note)
    values (r.partner_id, 'signup_reward', v_reward, 'signup:' || r.id::text, r.id, p_note)
    on conflict (idempotency_key) do nothing;
  end if;
end;
$$;

-- Checks whether a pending partner referral for p_student now meets the admin's qualification rules.
create or replace function private.partner_referral_check(p_student uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  r public.partner_referrals;
  pt public.partners;
  s jsonb := private.partner_settings();
  v_rule text := coalesce(s ->> 'qualify_on', 'first_test');
  v_why text;
  v_confirmed boolean;
  v_profile_ok boolean;
begin
  select * into r from public.partner_referrals where student_id = p_student and status = 'pending' for update;
  if not found then return; end if;
  if not coalesce((s ->> 'enabled')::boolean, true) then return; end if;

  select * into pt from public.partners where user_id = r.partner_id;
  if not found or pt.status = 'banned' then
    update public.partner_referrals set status = 'blocked', reason = 'Partner account unavailable' where id = r.id;
    return;
  end if;
  if pt.status <> 'active' then
    update public.partner_referrals set reason = 'Partner account is paused or pending approval' where id = r.id;
    return;
  end if;

  -- Account or phone ban check always applies
  if exists (select 1 from public.profiles p where p.id in (p_student, r.partner_id) and p.banned_at is not null)
     or private.user_phone_banned(p_student) is not null then
    update public.partner_referrals set status = 'blocked', reason = 'Account or device banned' where id = r.id;
    return;
  end if;

  select (u.email_confirmed_at is not null) into v_confirmed from auth.users u where u.id = p_student;
  if not coalesce(v_confirmed, false) then
    update public.partner_referrals set reason = 'Waiting for student to verify email' where id = r.id;
    return;
  end if;

  -- Same device as the partner's own phone is blocked unless this is a Trusted Centre
  if not pt.trusted_centre and exists (
    select 1 from public.device_accounts d
    join public.device_accounts o on o.device_hash = d.device_hash
    where d.user_id = p_student and o.user_id = r.partner_id
  ) then
    update public.partner_referrals set status = 'blocked', reason = 'Same device as partner account' where id = r.id;
    return;
  end if;

  if v_rule = 'verified_signup' then
    -- If device already seen and belongs to another student (and not trusted centre), block
    if not pt.trusted_centre and exists (select 1 from public.device_accounts d where d.user_id = p_student)
       and not private.phone_ok(p_student) then
      update public.partner_referrals set status = 'blocked', reason = 'Device already used by another account' where id = r.id;
      return;
    end if;
    perform private.partner_qualify_referral(r.id, 'Qualified student sign-up (email verified)');
    return;
  end if;

  if v_rule = 'profile_complete' then
    select (nullif(trim(coalesce(p.full_name, '')), '') is not null and nullif(trim(coalesce(p.state, '')), '') is not null)
      into v_profile_ok
    from public.profiles p where p.id = p_student;
    if not coalesce(v_profile_ok, false) then
      v_why := 'Waiting for student to finish profile setup';
    elsif not pt.trusted_centre and not exists (select 1 from public.device_accounts d where d.user_id = p_student) then
      v_why := 'Waiting for student to open the app';
    end if;
    if v_why is not null then
      update public.partner_referrals set reason = v_why where id = r.id;
      return;
    end if;
    if not pt.trusted_centre and not private.phone_ok(p_student) then
      update public.partner_referrals set status = 'blocked', reason = 'Device already used by another account' where id = r.id;
      return;
    end if;
    perform private.partner_qualify_referral(r.id, 'Qualified student sign-up (profile completed)');
    return;
  end if;

  -- Default: first_test
  if not exists (select 1 from public.attempts a where a.user_id = p_student and a.status = 'submitted') then
    v_why := 'Waiting for student to finish 1 practice test';
  elsif not pt.trusted_centre and not exists (select 1 from public.device_accounts d where d.user_id = p_student) then
    v_why := 'Waiting for student to use the app on their own phone';
  end if;
  if v_why is not null then
    update public.partner_referrals set reason = v_why where id = r.id;
    return;
  end if;
  if not pt.trusted_centre and not private.phone_ok(p_student) then
    update public.partner_referrals set status = 'blocked', reason = 'Device already used by another account' where id = r.id;
    return;
  end if;

  perform private.partner_qualify_referral(r.id, 'Qualified student sign-up (completed first test)');
end;
$$;

-- Trigger functions for automatic qualification & Premium commission
create or replace function private.partner_on_user_confirmed()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    perform private.partner_referral_check(new.id);
  end if;
  return null;
end;
$$;

create or replace function private.partner_on_profile_setup()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if nullif(trim(coalesce(new.full_name, '')), '') is not null
     and nullif(trim(coalesce(new.state, '')), '') is not null then
    perform private.partner_referral_check(new.id);
  end if;
  return null;
end;
$$;

create or replace function private.partner_on_attempt()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  perform private.partner_referral_check(new.user_id);
  return null;
end;
$$;

create or replace function private.partner_on_payment()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  r public.partner_referrals;
  pt public.partners;
  s jsonb := private.partner_settings();
  pc jsonb;
  v_net integer;
  v_comm integer;
  v_plan_name text;
  v_orig bigint;
begin
  -- Refund clawback
  if new.status = 'refunded' and old.status is distinct from 'refunded' then
    select l.amount_kobo, l.partner_id, l.referral_id
      into v_orig, r.partner_id, r.id
    from public.partner_ledger l
    where l.idempotency_key = 'prem:' || new.id::text;
    if found and v_orig > 0 then
      insert into public.partner_ledger (partner_id, kind, amount_kobo, idempotency_key, referral_id, payment_id, note)
      values (r.partner_id, 'commission_reversal', -v_orig, 'rev:' || new.id::text, r.id, new.id, 'Commission reversed after student payment refund')
      on conflict (idempotency_key) do nothing;
    end if;
    return null;
  end if;

  -- Real-money Premium plan payment succeeded (Paystack or Google Play)
  if new.status = 'success' and old.status is distinct from 'success'
     and new.plan_id is not null and new.item_kind is null and new.xp_pack is null and new.amount_kobo > 0 then
    if not coalesce((s ->> 'enabled')::boolean, true) then return null; end if;

    select * into r from public.partner_referrals where student_id = new.user_id and status <> 'blocked' for update;
    if not found then return null; end if;

    select * into pt from public.partners where user_id = r.partner_id;
    if not found or pt.status <> 'active' then return null; end if;
    if exists (select 1 from public.profiles p where p.id in (new.user_id, r.partner_id) and p.banned_at is not null) then
      return null;
    end if;

    -- Real paying customer auto-qualifies a pending partner referral
    if r.status = 'pending' then
      perform private.partner_qualify_referral(r.id, 'Qualified student sign-up (upgraded to Premium)');
    end if;

    pc := coalesce(s -> 'premium_commission', '{}'::jsonb);
    if not coalesce((pc ->> 'enabled')::boolean, false) then return null; end if;

    if coalesce(pc ->> 'scope', 'first_only') = 'first_only' and exists (
      select 1 from public.partner_ledger l where l.referral_id = r.id and l.kind = 'premium_commission'
    ) then
      return null;
    end if;

    v_net := greatest(coalesce(new.list_kobo, new.amount_kobo) - coalesce(new.discount_kobo, 0), 0);
    if coalesce(pc ->> 'mode', 'percent') = 'fixed' then
      v_comm := greatest(coalesce((pc ->> 'value')::integer, 0), 0);
    else
      v_comm := round(v_net * least(greatest(coalesce((pc ->> 'value')::integer, 0), 0), 80) / 100.0)::integer;
    end if;

    if v_comm > 0 then
      select name into v_plan_name from public.plans where id = new.plan_id;
      insert into public.partner_ledger (partner_id, kind, amount_kobo, idempotency_key, referral_id, payment_id, note)
      values (
        r.partner_id, 'premium_commission', v_comm, 'prem:' || new.id::text, r.id, new.id,
        'Premium upgrade commission (' || coalesce(v_plan_name, 'Premium') || ')'
      )
      on conflict (idempotency_key) do nothing;
    end if;
  end if;

  return null;
end;
$$;

drop trigger if exists partner_on_user_confirmed on auth.users;
create trigger partner_on_user_confirmed
after update of email_confirmed_at on auth.users
for each row execute function private.partner_on_user_confirmed();

drop trigger if exists partner_on_profile_setup on public.profiles;
create trigger partner_on_profile_setup
after insert or update of full_name, state on public.profiles
for each row execute function private.partner_on_profile_setup();

drop trigger if exists partner_on_attempt on public.attempts;
create trigger partner_on_attempt
after insert or update of status on public.attempts
for each row when (new.status = 'submitted'::public.attempt_status)
execute function private.partner_on_attempt();

drop trigger if exists partner_on_payment on public.payments;
create trigger partner_on_payment
after update of status on public.payments
for each row execute function private.partner_on_payment();

-- 5. Hook into existing handle_new_user, referral_apply, device_check_in, and price
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_code text := upper(trim(coalesce(new.raw_user_meta_data ->> 'referral_code', '')));
  v_partner uuid;
  v_ref uuid;
  v_s jsonb := private.partner_settings();
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(left(new.raw_user_meta_data ->> 'full_name', 120), ''))
  on conflict (id) do nothing;

  if v_code <> '' then
    if coalesce((v_s ->> 'enabled')::boolean, true) then
      select p.user_id into v_partner from public.partners p where p.referral_code = v_code and p.status = 'active';
    end if;
    if v_partner is not null and v_partner <> new.id then
      insert into public.partner_referrals (partner_id, student_id, code)
      values (v_partner, new.id, v_code)
      on conflict (student_id) do nothing;
      perform private.partner_referral_check(new.id);
    else
      select id into v_ref from public.profiles where referral_code = v_code;
      if v_ref is not null and v_ref <> new.id then
        insert into public.referrals (referrer, friend, code)
        values (v_ref, new.id, v_code)
        on conflict (friend) do nothing;
      end if;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.referral_apply(p_code text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text := upper(trim(coalesce(p_code, '')));
  v_partner uuid;
  v_ref uuid;
  v_s jsonb := private.partner_settings();
begin
  if v_uid is null or private.is_banned() then raise exception 'Not allowed' using errcode = '42501'; end if;
  if exists (select 1 from public.referrals where friend = v_uid)
     or exists (select 1 from public.partner_referrals where student_id = v_uid) then
    raise exception 'You already used a referral code.' using errcode = 'P0001';
  end if;
  if (select u.created_at from auth.users u where u.id = v_uid) < now() - interval '7 days' then
    raise exception 'Referral codes can only be added in your first 7 days.' using errcode = 'P0001';
  end if;

  -- Check Partner Hub code first
  if coalesce((v_s ->> 'enabled')::boolean, true) then
    select p.user_id into v_partner from public.partners p where p.referral_code = v_code and p.status = 'active';
    if v_partner is not null then
      if v_partner = v_uid then raise exception 'You cannot use your own code.' using errcode = 'P0001'; end if;
      insert into public.partner_referrals (partner_id, student_id, code) values (v_partner, v_uid, v_code);
      perform private.partner_referral_check(v_uid);
      return jsonb_build_object('ok', true, 'kind', 'partner');
    end if;
  end if;

  -- Existing student referral fallback
  select id into v_ref from public.profiles where referral_code = v_code;
  if v_ref is null then raise exception 'We could not find that code. Check it and try again.' using errcode = 'P0002'; end if;
  if v_ref = v_uid then raise exception 'You cannot use your own code.' using errcode = 'P0001'; end if;
  insert into public.referrals (referrer, friend, code) values (v_ref, v_uid, v_code);
  perform private.referral_check(v_uid);
  return jsonb_build_object('ok', true, 'kind', 'student');
end;
$$;

create or replace function public.device_check_in(p_ids text[], p_flags text[] default '{}'::text[])
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_kinds text[] := array['drm', 'android'];
  i integer;
  v_hash text;
  v_any text;
  v_flags text[] := coalesce(p_flags[1:10], '{}');
  v_ban text;
  v_clone boolean;
  v_taken_before boolean;
begin
  if v_uid is null then raise exception 'Not allowed' using errcode = '42501'; end if;
  if exists (select 1 from public.staff s where s.user_id = v_uid) then
    return public.my_status() || jsonb_build_object('clone', false);
  end if;
  v_taken_before := not private.phone_ok(v_uid);
  for i in 1 .. least(coalesce(cardinality(p_ids), 0), 2) loop
    v_hash := p_ids[i];
    if v_hash ~ '^[0-9a-f]{64}$' then
      v_any := coalesce(v_any, v_hash);
      insert into public.device_accounts (device_hash, user_id, kind, flags) values (v_hash, v_uid, v_kinds[i], v_flags)
      on conflict (device_hash, user_id) do update set last_seen = now(), flags = excluded.flags;
    end if;
  end loop;
  v_clone := exists (select 1 from unnest(v_flags) f where f like 'clone:%');
  if v_clone and not exists (select 1 from public.device_events e where e.user_id = v_uid and e.kind = 'clone' and e.at > now() - interval '1 day') then
    insert into public.device_events (user_id, device_hash, kind, detail) values (v_uid, v_any, 'clone', array_to_string(v_flags, ', '));
  end if;
  select b.reason into v_ban from public.banned_devices b where b.device_hash = any (p_ids) and b.lifted_at is null limit 1;
  if v_ban is not null then
    if not exists (select 1 from public.profiles p where p.id = v_uid and p.banned_at is not null) then
      perform private.ban_account(v_uid, 'Phone banned: ' || v_ban);
      insert into public.device_events (user_id, device_hash, kind, detail) values (v_uid, v_any, 'banned_phone_login', v_ban);
    end if;
  elsif not v_taken_before and not private.phone_ok(v_uid) then
    insert into public.device_events (user_id, device_hash, kind, detail) values (v_uid, v_any, 'second_account', 'Signed in on a phone that already has an account');
  end if;
  perform private.referral_check(v_uid);
  perform private.partner_referral_check(v_uid);
  return public.my_status() || jsonb_build_object('clone', v_clone);
end;
$$;

-- Update private.price to support Mini-Feature 2 (Referred student discount)
create or replace function private.price(p_uid uuid, p_plan public.plans, p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_codes text[] := private.code_list(p_code);
  v_code text;
  v_chk jsonb;
  v_off integer := 0;
  v_one integer;
  v_label text;
  s jsonb := private.ref_settings();
  v_pct integer := 0;
  v_friends integer := 0;
  v_per integer;
  v_amount integer;
  v_fee integer;
  v_ids uuid[] := '{}';
  v_list jsonb := '[]';
  v_labels text[] := '{}';
  v_scale numeric;
  -- Partner Hub student discount
  ps jsonb := private.partner_settings();
  sd jsonb;
  v_p_pct integer := 0;
  v_p_off integer := 0;
begin
  if cardinality(v_codes) > 3 then return jsonb_build_object('ok', false, 'error', 'too_many_codes'); end if;
  if cardinality(v_codes) > 0 then
    foreach v_code in array v_codes loop
      v_chk := private.check_code(p_uid, v_code, p_plan.id, 'checkout');
      if not (v_chk ->> 'ok')::boolean then return v_chk || jsonb_build_object('code', v_code); end if;
      if v_chk ->> 'kind' = 'pct' then
        v_one := round(p_plan.price_kobo * (v_chk ->> 'value')::integer / 100.0);
        v_labels := v_labels || ((v_chk ->> 'value') || '% off');
      else
        v_one := least((v_chk ->> 'value')::integer, p_plan.price_kobo);
        v_labels := v_labels || ('₦' || to_char((v_chk ->> 'value')::integer / 100, 'FM999,999,990') || ' off');
      end if;
      v_ids := v_ids || (v_chk ->> 'id')::uuid;
      v_list := v_list || jsonb_build_array(jsonb_build_object('id', v_chk ->> 'id', 'code', v_chk ->> 'code', 'off_kobo', v_one, 'label', v_labels[cardinality(v_labels)]));
      v_off := v_off + v_one;
    end loop;
    v_label := array_to_string(v_labels, ' + ');
  elsif p_uid is not null then
    -- Existing student-invite discount
    if coalesce((s ->> 'enabled')::boolean, true) then
      v_per := greatest(coalesce((s ->> 'pct_per_friend')::int, 10), 1);
      v_pct := least(private.referral_unspent(p_uid) * v_per, least(coalesce((s ->> 'max_pct')::int, 100), 100));
      if v_pct > 0 then
        v_friends := ceil(v_pct::numeric / v_per)::int;
        v_off := round(p_plan.price_kobo * v_pct / 100.0);
        v_label := v_pct || '% off from ' || v_friends || case when v_friends = 1 then ' invited friend' else ' invited friends' end;
      end if;
    end if;

    -- Mini-Feature 2: Partner referral student discount (applies higher of partner discount or student-invite discount)
    sd := coalesce(ps -> 'student_discount', '{}'::jsonb);
    if coalesce((ps ->> 'enabled')::boolean, true) and coalesce((sd ->> 'enabled')::boolean, false) then
      if exists (
        select 1 from public.partner_referrals pr
        join public.partners pt on pt.user_id = pr.partner_id
        where pr.student_id = p_uid and pr.status <> 'blocked' and pt.status <> 'banned'
      ) then
        if coalesce(sd ->> 'scope', 'first_only') = 'every_payment'
           or not exists (
             select 1 from public.payments py
             where py.user_id = p_uid and py.status = 'success' and py.plan_id is not null
               and py.item_kind is null and py.xp_pack is null and py.amount_kobo > 0
           ) then
          v_p_pct := least(greatest(coalesce((sd ->> 'pct')::int, 0), 0), 80);
          v_p_off := round(p_plan.price_kobo * v_p_pct / 100.0);
          if v_p_off > v_off then
            v_off := v_p_off;
            v_friends := 0;
            v_label := v_p_pct || '% off — Partner referral discount';
          end if;
        end if;
      end if;
    end if;
  end if;

  v_off := least(v_off, p_plan.price_kobo);
  if v_off > 0 and v_off < p_plan.price_kobo then v_off := least(v_off, greatest(p_plan.price_kobo - 10000, 0)); end if;
  if jsonb_array_length(v_list) > 0 then
    v_scale := v_off::numeric / greatest((select sum((x ->> 'off_kobo')::int) from jsonb_array_elements(v_list) x), 1);
    if v_scale < 1 then
      v_list := (select jsonb_agg(x || jsonb_build_object('off_kobo', floor((x ->> 'off_kobo')::int * v_scale)::int)) from jsonb_array_elements(v_list) x);
    end if;
  end if;
  v_amount := p_plan.price_kobo - v_off;
  v_fee := private.paystack_fee(v_amount);
  return jsonb_build_object('ok', true, 'plan', p_plan.code, 'list_kobo', p_plan.price_kobo, 'discount_kobo', v_off,
    'fee_kobo', v_fee, 'amount_kobo', v_amount + v_fee,
    'code', nullif(array_to_string(array(select x ->> 'code' from jsonb_array_elements(v_list) x), ', '), ''),
    'code_id', v_ids[1], 'code_ids', to_jsonb(v_ids),
    'codes', (select coalesce(jsonb_agg(x - 'id'), '[]') from jsonb_array_elements(v_list) x),
    'code_discounts', (select coalesce(jsonb_object_agg(x ->> 'id', (x ->> 'off_kobo')::int), '{}') from jsonb_array_elements(v_list) x),
    'label', v_label, 'referral_friends', v_friends);
end;
$$;

-- 6. Public & Partner RPCs
create or replace function public.partner_public_config()
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  with s as (select private.partner_settings() as cfg)
  select jsonb_build_object(
    'enabled', coalesce((cfg ->> 'enabled')::boolean, true),
    'require_approval', coalesce((cfg ->> 'require_approval')::boolean, false),
    'show_rates_public', coalesce((cfg ->> 'show_rates_public')::boolean, true),
    'per_student_kobo', case when coalesce((cfg ->> 'show_rates_public')::boolean, true) then coalesce((cfg ->> 'per_student_kobo')::int, 10000) else null end,
    'qualify_on', coalesce(cfg ->> 'qualify_on', 'first_test'),
    'min_withdrawal_kobo', coalesce((cfg ->> 'min_withdrawal_kobo')::int, 200000),
    'max_daily_withdrawal_kobo', coalesce((cfg ->> 'max_daily_withdrawal_kobo')::int, 5000000),
    'payout_mode', coalesce(cfg ->> 'payout_mode', 'manual'),
    'premium_commission', coalesce(cfg -> 'premium_commission', jsonb_build_object('enabled', false)),
    'student_discount', coalesce(cfg -> 'student_discount', jsonb_build_object('enabled', false)),
    'stats', jsonb_build_object(
      'questions', (select count(*) from public.questions where status = 'published' and deleted_at is null),
      'subjects', (select count(*) from public.subjects),
      'study_items', (select count(*) from public.study_items where deleted_at is null)
    ),
    'sample_plan_kobo', coalesce((select min(price_kobo) from public.plans where is_active = true), 200000)
  )
  from s;
$$;

create or replace function public.partner_register(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_existing public.partners;
  v_s jsonb := private.partner_settings();
  v_name text := trim(coalesce(p ->> 'full_name', ''));
  v_org text := nullif(left(trim(coalesce(p ->> 'organization_name', '')), 120), '');
  v_ind text := trim(coalesce(p ->> 'industry', 'none'));
  v_ind_other text := nullif(left(trim(coalesce(p ->> 'industry_other', '')), 120), '');
  v_heard text := trim(coalesce(p ->> 'heard_from', 'printed_letter'));
  v_heard_other text := nullif(left(trim(coalesce(p ->> 'heard_from_other', '')), 120), '');
  v_phone text := nullif(left(trim(coalesce(p ->> 'phone', '')), 24), '');
  v_code text;
  v_status text;
begin
  if v_uid is null then raise exception 'Please log in first.' using errcode = '28000'; end if;
  if private.is_banned(v_uid) then raise exception 'This account cannot join Partnering Hub.' using errcode = '42501'; end if;
  if not coalesce((v_s ->> 'enabled')::boolean, true) then
    raise exception 'Partnering Hub registration is paused right now.' using errcode = 'P0001';
  end if;

  select * into v_existing from public.partners where user_id = v_uid;
  if found then
    return jsonb_build_object('ok', true, 'already', true, 'referral_code', v_existing.referral_code, 'status', v_existing.status);
  end if;

  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Enter your full name (at least 2 characters).' using errcode = '22023';
  end if;
  if v_ind not in ('school', 'tutorial_class', 'jamb_centre', 'cybercafe', 'teacher', 'student_ambassador', 'content_creator', 'other', 'none') then
    raise exception 'Choose a valid industry.' using errcode = '22023';
  end if;
  if v_heard not in ('printed_letter', 'whatsapp', 'friend_colleague', 'social_media', 'search', 'school_visit', 'other') then
    raise exception 'Tell us how you heard about SolutionTee.' using errcode = '22023';
  end if;

  select email into v_email from auth.users where id = v_uid;
  v_code := private.partner_gen_code(coalesce(v_org, v_name));
  v_status := case when coalesce((v_s ->> 'require_approval')::boolean, false) then 'pending_approval' else 'active' end;

  insert into public.partners (
    user_id, full_name, email, organization_name, industry, industry_other,
    heard_from, heard_from_other, phone, referral_code, status
  ) values (
    v_uid, v_name, coalesce(v_email, ''), v_org, v_ind, v_ind_other,
    v_heard, v_heard_other, v_phone, v_code, v_status
  );

  update public.profiles set full_name = coalesce(nullif(full_name, ''), v_name) where id = v_uid;

  return jsonb_build_object('ok', true, 'already', false, 'referral_code', v_code, 'status', v_status);
end;
$$;

create or replace function public.partner_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  pt public.partners;
  s jsonb := private.partner_settings();
  v_day date := (now() at time zone 'Africa/Lagos')::date;
  v_balance bigint;
  v_total_earned bigint;
  v_total_withdrawn bigint;
  v_today_withdrawn bigint;
  v_prem_earned bigint;
  v_min_wd bigint := coalesce((s ->> 'min_withdrawal_kobo')::bigint, 200000);
  v_max_day bigint := coalesce((s ->> 'max_daily_withdrawal_kobo')::bigint, 5000000);
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '28000'; end if;
  select * into pt from public.partners where user_id = v_uid;
  if not found then return jsonb_build_object('registered', false); end if;

  v_balance := private.partner_balance(v_uid);
  select coalesce(sum(amount_kobo), 0)::bigint into v_total_earned
  from public.partner_ledger where partner_id = v_uid and kind in ('signup_reward', 'premium_commission', 'commission_reversal', 'admin_adjustment') and amount_kobo > 0;

  select coalesce(sum(amount_kobo), 0)::bigint into v_prem_earned
  from public.partner_ledger where partner_id = v_uid and kind in ('premium_commission', 'commission_reversal');

  select coalesce(sum(amount_kobo), 0)::bigint into v_total_withdrawn
  from public.partner_withdrawals where partner_id = v_uid and status = 'paid';

  select coalesce(sum(amount_kobo), 0)::bigint into v_today_withdrawn
  from public.partner_withdrawals where partner_id = v_uid and lagos_day = v_day and status in ('pending', 'processing', 'paid');

  return jsonb_build_object(
    'registered', true,
    'partner', jsonb_build_object(
      'full_name', pt.full_name,
      'email', pt.email,
      'organization_name', pt.organization_name,
      'industry', pt.industry,
      'heard_from', pt.heard_from,
      'phone', pt.phone,
      'referral_code', pt.referral_code,
      'status', pt.status,
      'trusted_centre', pt.trusted_centre,
      'paused_reason', pt.paused_reason,
      'bank_code', pt.bank_code,
      'bank_name', pt.bank_name,
      'account_number', case when pt.account_number is not null then '******' || right(pt.account_number, 4) else null end,
      'account_number_raw', pt.account_number,
      'account_name', pt.account_name,
      'bank_verified_at', pt.bank_verified_at,
      'created_at', pt.created_at
    ),
    'settings', jsonb_build_object(
      'enabled', coalesce((s ->> 'enabled')::boolean, true),
      'per_student_kobo', coalesce((s ->> 'per_student_kobo')::int, 10000),
      'qualify_on', coalesce(s ->> 'qualify_on', 'first_test'),
      'min_withdrawal_kobo', v_min_wd,
      'max_daily_withdrawal_kobo', v_max_day,
      'payout_mode', coalesce(s ->> 'payout_mode', 'manual'),
      'premium_commission', coalesce(s -> 'premium_commission', jsonb_build_object('enabled', false)),
      'student_discount', coalesce(s -> 'student_discount', jsonb_build_object('enabled', false))
    ),
    'summary', jsonb_build_object(
      'available_kobo', v_balance,
      'total_earned_kobo', v_total_earned,
      'premium_earned_kobo', greatest(v_prem_earned, 0),
      'total_withdrawn_kobo', v_total_withdrawn,
      'today_withdrawn_kobo', v_today_withdrawn,
      'remaining_daily_kobo', greatest(v_max_day - v_today_withdrawn, 0),
      'qualified_count', (select count(*) from public.partner_referrals where partner_id = v_uid and status = 'qualified'),
      'pending_count', (select count(*) from public.partner_referrals where partner_id = v_uid and status = 'pending'),
      'blocked_count', (select count(*) from public.partner_referrals where partner_id = v_uid and status = 'blocked'),
      'premium_students_count', (select count(distinct referral_id) from public.partner_ledger where partner_id = v_uid and kind = 'premium_commission')
    ),
    'referrals', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select
          r.id,
          case
            when nullif(trim(coalesce(pr.full_name, '')), '') is not null then
              split_part(trim(pr.full_name), ' ', 1) ||
              case when position(' ' in trim(pr.full_name)) > 0 then ' ' || left(split_part(trim(pr.full_name), ' ', 2), 1) || '.' else '' end
            else 'Student'
          end as student_label,
          case
            when u.email is not null and position('@' in u.email) > 2 then
              left(u.email, 2) || '***@' || split_part(u.email, '@', 2)
            else '***'
          end as email_masked,
          r.status,
          r.reason,
          r.signup_reward_kobo,
          coalesce((select sum(l.amount_kobo) from public.partner_ledger l where l.referral_id = r.id and l.kind in ('premium_commission', 'commission_reversal')), 0)::bigint as premium_kobo,
          r.created_at,
          r.qualified_at
        from public.partner_referrals r
        left join public.profiles pr on pr.id = r.student_id
        left join auth.users u on u.id = r.student_id
        where r.partner_id = v_uid
        order by r.created_at desc
        limit 100
      ) t
    ), '[]'::jsonb),
    'ledger', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select id, kind, amount_kobo, note, created_at
        from public.partner_ledger
        where partner_id = v_uid
        order by created_at desc
        limit 100
      ) t
    ), '[]'::jsonb),
    'withdrawals', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select id, amount_kobo, status, payout_mode, bank_name,
               '******' || right(account_number, 4) as account_masked,
               account_name, admin_note, fail_reason, created_at, paid_at
        from public.partner_withdrawals
        where partner_id = v_uid
        order by created_at desc
        limit 50
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.partner_request_withdrawal(
  p_amount_kobo bigint,
  p_bank_code text,
  p_bank_name text,
  p_account_number text,
  p_account_name text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  pt public.partners;
  s jsonb := private.partner_settings();
  v_min bigint := greatest(coalesce((s ->> 'min_withdrawal_kobo')::bigint, 200000), 10000);
  v_max_day bigint := greatest(coalesce((s ->> 'max_daily_withdrawal_kobo')::bigint, 5000000), v_min);
  v_mode text := coalesce(s ->> 'payout_mode', 'manual');
  v_day date := (now() at time zone 'Africa/Lagos')::date;
  v_balance bigint;
  v_today bigint;
  v_wd_id uuid;
  v_acct text := regexp_replace(coalesce(p_account_number, ''), '[^0-9]', '', 'g');
  v_bcode text := trim(coalesce(p_bank_code, ''));
  v_bname text := left(trim(coalesce(p_bank_name, '')), 100);
  v_aname text := left(trim(coalesce(p_account_name, '')), 120);
begin
  if v_uid is null then raise exception 'Please log in again.' using errcode = '28000'; end if;
  if private.is_banned(v_uid) then raise exception 'Account is banned.' using errcode = '42501'; end if;

  -- Row lock prevents concurrent double-withdraw race condition
  select * into pt from public.partners where user_id = v_uid for update;
  if not found then raise exception 'Partner account not found.' using errcode = 'P0002'; end if;
  if pt.status <> 'active' then raise exception 'Your partner account must be active to withdraw.' using errcode = '42501'; end if;
  if not coalesce((s ->> 'enabled')::boolean, true) then raise exception 'Withdrawals are paused right now.' using errcode = 'P0001'; end if;

  if length(v_acct) <> 10 or v_bcode = '' or v_bname = '' or length(v_aname) < 2 then
    raise exception 'Verify your Nigerian bank and 10-digit account number first.' using errcode = '22023';
  end if;
  if p_amount_kobo is null or p_amount_kobo < v_min then
    raise exception 'Minimum withdrawal is ₦%.' , to_char(v_min / 100, 'FM999,999,990') using errcode = '22023';
  end if;

  v_balance := private.partner_balance(v_uid);
  if p_amount_kobo > v_balance then
    raise exception 'Insufficient available balance.' using errcode = 'P0001';
  end if;

  select coalesce(sum(amount_kobo), 0)::bigint into v_today
  from public.partner_withdrawals
  where partner_id = v_uid and lagos_day = v_day and status in ('pending', 'processing', 'paid');

  if v_today + p_amount_kobo > v_max_day then
    raise exception 'This exceeds your daily withdrawal limit (₦% per day). Remaining today: ₦%.',
      to_char(v_max_day / 100, 'FM999,999,990'),
      to_char(greatest(v_max_day - v_today, 0) / 100, 'FM999,999,990')
    using errcode = 'P0001';
  end if;

  -- Save/update verified bank details on partner profile (reset recipient_code if bank/acct changed)
  update public.partners
  set bank_code = v_bcode,
      bank_name = v_bname,
      account_number = v_acct,
      account_name = v_aname,
      recipient_code = case when bank_code = v_bcode and account_number = v_acct then recipient_code else null end,
      bank_verified_at = now()
  where user_id = v_uid;

  insert into public.partner_withdrawals (
    partner_id, amount_kobo, status, payout_mode, bank_code, bank_name, account_number, account_name,
    recipient_code, lagos_day
  ) values (
    v_uid, p_amount_kobo, 'pending', v_mode, v_bcode, v_bname, v_acct, v_aname,
    case when pt.bank_code = v_bcode and pt.account_number = v_acct then pt.recipient_code else null end,
    v_day
  )
  returning id into v_wd_id;

  insert into public.partner_ledger (partner_id, kind, amount_kobo, idempotency_key, withdrawal_id, note, created_by)
  values (
    v_uid, 'withdrawal_hold', -p_amount_kobo, 'wd:' || v_wd_id::text, v_wd_id,
    'Withdrawal requested to ' || v_bname || ' (******' || right(v_acct, 4) || ')', v_uid
  );

  return jsonb_build_object(
    'ok', true,
    'withdrawal_id', v_wd_id,
    'payout_mode', v_mode,
    'amount_kobo', p_amount_kobo,
    'new_balance_kobo', v_balance - p_amount_kobo,
    'partner_email', pt.email,
    'partner_name', pt.full_name
  );
end;
$$;

-- 7. Service-role Paystack payout RPCs (ONLY callable by Edge Functions)
create or replace function public.partner_payout_begin(p_withdrawal uuid, p_actor uuid, p_auto boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  w public.partner_withdrawals;
  s jsonb := private.partner_settings();
  v_ref text;
begin
  select * into w from public.partner_withdrawals where id = p_withdrawal for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'Withdrawal not found.'); end if;
  if w.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error',
      case w.status
        when 'processing' then 'Transfer is already on its way.'
        when 'paid' then 'Already paid.'
        else 'This withdrawal is no longer pending.'
      end);
  end if;
  if p_auto and coalesce(s ->> 'payout_mode', 'manual') <> 'paystack_auto' then
    return jsonb_build_object('ok', false, 'error', 'Automatic Paystack payout is turned off.');
  end if;

  v_ref := coalesce(w.payout_ref, 'pt_' || substr(md5(gen_random_uuid()::text), 1, 20));
  update public.partner_withdrawals
  set status = 'processing', payout_ref = v_ref, processed_by = coalesce(p_actor, processed_by), fail_reason = null
  where id = w.id;

  insert into public.audit_log (actor, action, table_name, row_id, after)
  values (p_actor, case when p_auto then 'partner_payout_auto' else 'partner_payout_send' end,
          'partner_withdrawals', w.id::text,
          jsonb_build_object('amount_kobo', w.amount_kobo, 'ref', v_ref, 'bank_code', w.bank_code));

  return jsonb_build_object(
    'ok', true,
    'id', w.id,
    'partner_id', w.partner_id,
    'ref', v_ref,
    'amount_kobo', w.amount_kobo,
    'name', w.account_name,
    'account_number', w.account_number,
    'bank_code', w.bank_code,
    'bank_name', w.bank_name,
    'recipient_code', w.recipient_code
  );
end;
$$;

create or replace function public.partner_payout_recipient(p_partner uuid, p_withdrawal uuid, p_code text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  update public.partners set recipient_code = left(p_code, 80) where user_id = p_partner;
  update public.partner_withdrawals set recipient_code = left(p_code, 80) where id = p_withdrawal;
end;
$$;

create or replace function public.partner_payout_result(
  p_ref text,
  p_status text,
  p_transfer_code text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  w public.partner_withdrawals;
  pt public.partners;
  v text;
begin
  select * into w from public.partner_withdrawals where payout_ref = p_ref for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown_partner_payout'); end if;

  -- Requeue back to pending (e.g. Paystack balance low / OTP on before transfer accepted; balance remains held)
  if p_status = 'requeue' then
    if w.status = 'processing' then
      update public.partner_withdrawals
      set status = 'pending', fail_reason = left(coalesce(p_note, 'Queued for admin review'), 300), payout_ref = null
      where id = w.id;
    end if;
    return jsonb_build_object('ok', true, 'status', 'pending');
  end if;

  v := case p_status
    when 'success' then 'paid'
    when 'failed' then 'failed'
    when 'reversed' then 'failed'
    when 'abandoned' then 'failed'
    else 'processing'
  end;

  if w.status = 'paid' and p_status <> 'reversed' then
    return jsonb_build_object('ok', true, 'status', 'paid');
  end if;
  if w.status = v and v <> 'processing' then
    return jsonb_build_object('ok', true, 'status', v);
  end if;

  update public.partner_withdrawals
  set status = v,
      transfer_code = coalesce(left(p_transfer_code, 80), transfer_code),
      fail_reason = case when v = 'failed' then left(coalesce(p_note, 'Paystack transfer failed'), 300) else null end,
      paid_at = case when v = 'paid' then coalesce(paid_at, now()) else paid_at end
  where id = w.id;

  -- Automatically refund partner ledger on failed or reversed transfer
  if v = 'failed' then
    insert into public.partner_ledger (partner_id, kind, amount_kobo, idempotency_key, withdrawal_id, note)
    values (
      w.partner_id, 'withdrawal_refund', w.amount_kobo, 'wdref:' || w.id::text, w.id,
      'Refunded to balance: ' || left(coalesce(p_note, 'Paystack transfer could not complete'), 180)
    )
    on conflict (idempotency_key) do nothing;
  end if;

  select * into pt from public.partners where user_id = w.partner_id;
  return jsonb_build_object(
    'ok', true,
    'status', v,
    'partner_email', pt.email,
    'partner_name', pt.full_name,
    'amount_kobo', w.amount_kobo,
    'bank_name', w.bank_name,
    'account_masked', '******' || right(w.account_number, 4)
  );
end;
$$;

-- 8. Admin RPCs (2FA-gated via public.am_money_admin())
create or replace function public.admin_partner_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not public.am_money_admin() then raise exception 'Admins with 2-step login only.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'settings', private.partner_settings(),
    'paystack_payouts_flag', coalesce((select enabled from public.feature_flags where key = 'paystack_payouts'), false),
    'kpis', jsonb_build_object(
      'total_partners', (select count(*) from public.partners),
      'active_partners', (select count(*) from public.partners where status = 'active'),
      'pending_approval', (select count(*) from public.partners where status = 'pending_approval'),
      'qualified_students', (select count(*) from public.partner_referrals where status = 'qualified'),
      'pending_students', (select count(*) from public.partner_referrals where status = 'pending'),
      'total_earned_kobo', coalesce((select sum(amount_kobo) from public.partner_ledger where kind in ('signup_reward', 'premium_commission', 'commission_reversal', 'admin_adjustment')), 0)::bigint,
      'total_paid_kobo', coalesce((select sum(amount_kobo) from public.partner_withdrawals where status = 'paid'), 0)::bigint,
      'pending_withdrawals_count', (select count(*) from public.partner_withdrawals where status in ('pending', 'processing')),
      'pending_withdrawals_kobo', coalesce((select sum(amount_kobo) from public.partner_withdrawals where status in ('pending', 'processing')), 0)::bigint
    ),
    'partners', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select
          p.user_id, p.full_name, p.email, p.organization_name, p.industry, p.industry_other,
          p.heard_from, p.heard_from_other, p.phone, p.referral_code, p.status, p.trusted_centre,
          p.paused_reason, p.bank_name, p.account_name,
          case when p.account_number is not null then '******' || right(p.account_number, 4) else null end as account_masked,
          p.created_at,
          private.partner_balance(p.user_id) as available_kobo,
          coalesce((select sum(l.amount_kobo) from public.partner_ledger l where l.partner_id = p.user_id and l.kind in ('signup_reward', 'premium_commission', 'commission_reversal', 'admin_adjustment')), 0)::bigint as earned_kobo,
          (select count(*) from public.partner_referrals r where r.partner_id = p.user_id and r.status = 'qualified') as qualified_count,
          (select count(*) from public.partner_referrals r where r.partner_id = p.user_id and r.status = 'pending') as pending_count,
          (select count(distinct l.referral_id) from public.partner_ledger l where l.partner_id = p.user_id and l.kind = 'premium_commission') as premium_count
        from public.partners p
        order by p.created_at desc
        limit 500
      ) t
    ), '[]'::jsonb),
    'withdrawals', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select
          w.id, w.partner_id, p.full_name as partner_name, p.email as partner_email, p.referral_code,
          w.amount_kobo, w.status, w.payout_mode, w.bank_code, w.bank_name, w.account_number, w.account_name,
          w.payout_ref, w.transfer_code, w.admin_note, w.fail_reason, w.created_at, w.paid_at
        from public.partner_withdrawals w
        join public.partners p on p.user_id = w.partner_id
        order by case when w.status = 'pending' then 0 when w.status = 'processing' then 1 else 2 end, w.created_at desc
        limit 200
      ) t
    ), '[]'::jsonb),
    'by_industry', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select p.industry, count(distinct p.user_id) as partners,
               count(r.id) filter (where r.status = 'qualified') as qualified_students
        from public.partners p
        left join public.partner_referrals r on r.partner_id = p.user_id
        group by p.industry
        order by partners desc
      ) t
    ), '[]'::jsonb),
    'by_heard_from', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select p.heard_from, count(distinct p.user_id) as partners,
               count(r.id) filter (where r.status = 'qualified') as qualified_students
        from public.partners p
        left join public.partner_referrals r on r.partner_id = p.user_id
        group by p.heard_from
        order by partners desc
      ) t
    ), '[]'::jsonb),
    'recent_ledger', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select l.id, l.partner_id, p.full_name as partner_name, p.referral_code,
               l.kind, l.amount_kobo, l.note, l.created_at
        from public.partner_ledger l
        join public.partners p on p.user_id = l.partner_id
        order by l.created_at desc
        limit 100
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.admin_partner_save_settings(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_before jsonb := private.partner_settings();
  v_min bigint := greatest(coalesce((p ->> 'min_withdrawal_kobo')::bigint, 200000), 10000);
  v_max bigint := greatest(coalesce((p ->> 'max_daily_withdrawal_kobo')::bigint, 5000000), v_min);
  v_qual text := coalesce(p ->> 'qualify_on', 'first_test');
  v_mode text := coalesce(p ->> 'payout_mode', 'manual');
  v_pc_mode text := coalesce(p -> 'premium_commission' ->> 'mode', 'percent');
  v_pc_scope text := coalesce(p -> 'premium_commission' ->> 'scope', 'first_only');
  v_sd_scope text := coalesce(p -> 'student_discount' ->> 'scope', 'first_only');
  v_next jsonb;
begin
  if not public.am_money_admin() then raise exception 'Admins with 2-step login only.' using errcode = '42501'; end if;
  if v_qual not in ('verified_signup', 'profile_complete', 'first_test') then raise exception 'Invalid qualification rule.' using errcode = '22023'; end if;
  if v_mode not in ('manual', 'paystack_approve', 'paystack_auto') then raise exception 'Invalid payout mode.' using errcode = '22023'; end if;
  if v_pc_mode not in ('fixed', 'percent') then raise exception 'Invalid commission mode.' using errcode = '22023'; end if;
  if v_pc_scope not in ('first_only', 'every_payment') then raise exception 'Invalid commission scope.' using errcode = '22023'; end if;
  if v_sd_scope not in ('first_only', 'every_payment') then raise exception 'Invalid discount scope.' using errcode = '22023'; end if;

  v_next := jsonb_build_object(
    'enabled', coalesce((p ->> 'enabled')::boolean, true),
    'require_approval', coalesce((p ->> 'require_approval')::boolean, false),
    'show_rates_public', coalesce((p ->> 'show_rates_public')::boolean, true),
    'per_student_kobo', least(greatest(coalesce((p ->> 'per_student_kobo')::int, 10000), 0), 10000000),
    'qualify_on', v_qual,
    'min_withdrawal_kobo', v_min,
    'max_daily_withdrawal_kobo', v_max,
    'payout_mode', v_mode,
    'premium_commission', jsonb_build_object(
      'enabled', coalesce((p -> 'premium_commission' ->> 'enabled')::boolean, false),
      'mode', v_pc_mode,
      'value', case
        when v_pc_mode = 'percent' then least(greatest(coalesce((p -> 'premium_commission' ->> 'value')::int, 10), 1), 80)
        else least(greatest(coalesce((p -> 'premium_commission' ->> 'value')::int, 50000), 0), 10000000)
      end,
      'scope', v_pc_scope
    ),
    'student_discount', jsonb_build_object(
      'enabled', coalesce((p -> 'student_discount' ->> 'enabled')::boolean, false),
      'pct', least(greatest(coalesce((p -> 'student_discount' ->> 'pct')::int, 10), 1), 80),
      'scope', v_sd_scope
    )
  );

  insert into public.app_settings (key, value, description, is_public, updated_by)
  values ('partner_hub', v_next, 'SolutionTee Partnering Hub settings', false, (select auth.uid()))
  on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now();

  insert into public.audit_log (actor, action, table_name, row_id, before, after)
  values ((select auth.uid()), 'partner_settings_save', 'app_settings', 'partner_hub', v_before, v_next);

  return jsonb_build_object('ok', true, 'settings', v_next);
end;
$$;

create or replace function public.admin_partner_update(p_partner uuid, p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_before public.partners;
  v_status text;
  v_trusted boolean;
  v_reason text;
begin
  if not public.am_money_admin() then raise exception 'Admins with 2-step login only.' using errcode = '42501'; end if;
  select * into v_before from public.partners where user_id = p_partner for update;
  if not found then raise exception 'Partner not found.' using errcode = 'P0002'; end if;

  v_status := coalesce(p ->> 'status', v_before.status);
  if v_status not in ('pending_approval', 'active', 'paused', 'banned') then
    raise exception 'Invalid status.' using errcode = '22023';
  end if;
  v_trusted := coalesce((p ->> 'trusted_centre')::boolean, v_before.trusted_centre);
  v_reason := case when p ? 'paused_reason' then nullif(left(trim(coalesce(p ->> 'paused_reason', '')), 300), '') else v_before.paused_reason end;

  update public.partners
  set status = v_status, trusted_centre = v_trusted, paused_reason = v_reason
  where user_id = p_partner;

  insert into public.audit_log (actor, action, table_name, row_id, before, after)
  values (
    (select auth.uid()), 'partner_update', 'partners', p_partner::text,
    jsonb_build_object('status', v_before.status, 'trusted_centre', v_before.trusted_centre, 'paused_reason', v_before.paused_reason),
    jsonb_build_object('status', v_status, 'trusted_centre', v_trusted, 'paused_reason', v_reason)
  );

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_partner_adjust(p_partner uuid, p_amount_kobo bigint, p_note text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  pt public.partners;
  v_note text := left(trim(coalesce(p_note, '')), 240);
  v_bal bigint;
begin
  if not public.am_money_admin() then raise exception 'Admins with 2-step login only.' using errcode = '42501'; end if;
  if p_amount_kobo is null or p_amount_kobo = 0 then raise exception 'Amount cannot be zero.' using errcode = '22023'; end if;
  if length(v_note) < 3 then raise exception 'Enter a short reason for this adjustment.' using errcode = '22023'; end if;

  select * into pt from public.partners where user_id = p_partner for update;
  if not found then raise exception 'Partner not found.' using errcode = 'P0002'; end if;

  insert into public.partner_ledger (partner_id, kind, amount_kobo, idempotency_key, note, created_by)
  values (p_partner, 'admin_adjustment', p_amount_kobo, 'adj:' || gen_random_uuid()::text, v_note, (select auth.uid()));

  v_bal := private.partner_balance(p_partner);
  insert into public.audit_log (actor, action, table_name, row_id, after)
  values ((select auth.uid()), 'partner_adjust', 'partner_ledger', p_partner::text,
          jsonb_build_object('amount_kobo', p_amount_kobo, 'note', v_note, 'new_balance_kobo', v_bal));

  return jsonb_build_object('ok', true, 'new_balance_kobo', v_bal);
end;
$$;

create or replace function public.admin_partner_detail(p_partner uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not public.am_money_admin() then raise exception 'Admins with 2-step login only.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'referrals', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select r.id, r.student_id, pr.full_name, u.email, r.status, r.reason, r.signup_reward_kobo, r.created_at, r.qualified_at
        from public.partner_referrals r
        left join public.profiles pr on pr.id = r.student_id
        left join auth.users u on u.id = r.student_id
        where r.partner_id = p_partner
        order by r.created_at desc
        limit 200
      ) t
    ), '[]'::jsonb),
    'ledger', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select id, kind, amount_kobo, note, created_at
        from public.partner_ledger
        where partner_id = p_partner
        order by created_at desc
        limit 100
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.admin_partner_withdrawal_manual_paid(p_withdrawal uuid, p_note text default '')
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  w public.partner_withdrawals;
  pt public.partners;
  v_note text := nullif(left(trim(coalesce(p_note, '')), 300), '');
begin
  if not public.am_money_admin() then raise exception 'Admins with 2-step login only.' using errcode = '42501'; end if;
  select * into w from public.partner_withdrawals where id = p_withdrawal for update;
  if not found then raise exception 'Withdrawal not found.' using errcode = 'P0002'; end if;
  if w.status <> 'pending' then raise exception 'Only pending withdrawals can be marked paid.' using errcode = 'P0001'; end if;

  update public.partner_withdrawals
  set status = 'paid', paid_at = now(), processed_by = (select auth.uid()), admin_note = v_note
  where id = w.id;

  insert into public.audit_log (actor, action, table_name, row_id, after)
  values ((select auth.uid()), 'partner_withdrawal_manual_paid', 'partner_withdrawals', w.id::text,
          jsonb_build_object('amount_kobo', w.amount_kobo, 'note', v_note));

  select * into pt from public.partners where user_id = w.partner_id;
  return jsonb_build_object(
    'ok', true,
    'partner_email', pt.email,
    'partner_name', pt.full_name,
    'amount_kobo', w.amount_kobo,
    'bank_name', w.bank_name,
    'account_masked', '******' || right(w.account_number, 4)
  );
end;
$$;

create or replace function public.admin_partner_withdrawal_reject(p_withdrawal uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  w public.partner_withdrawals;
  pt public.partners;
  v_reason text := left(trim(coalesce(p_reason, '')), 300);
begin
  if not public.am_money_admin() then raise exception 'Admins with 2-step login only.' using errcode = '42501'; end if;
  if length(v_reason) < 3 then raise exception 'Give a short reason for rejecting this withdrawal.' using errcode = '22023'; end if;

  select * into w from public.partner_withdrawals where id = p_withdrawal for update;
  if not found then raise exception 'Withdrawal not found.' using errcode = 'P0002'; end if;
  if w.status <> 'pending' then raise exception 'Only pending withdrawals can be rejected.' using errcode = 'P0001'; end if;

  update public.partner_withdrawals
  set status = 'rejected', admin_note = v_reason, processed_by = (select auth.uid())
  where id = w.id;

  insert into public.partner_ledger (partner_id, kind, amount_kobo, idempotency_key, withdrawal_id, note, created_by)
  values (w.partner_id, 'withdrawal_refund', w.amount_kobo, 'wdref:' || w.id::text, w.id,
          'Withdrawal rejected — refunded to balance: ' || v_reason, (select auth.uid()))
  on conflict (idempotency_key) do nothing;

  insert into public.audit_log (actor, action, table_name, row_id, after)
  values ((select auth.uid()), 'partner_withdrawal_reject', 'partner_withdrawals', w.id::text,
          jsonb_build_object('amount_kobo', w.amount_kobo, 'reason', v_reason));

  select * into pt from public.partners where user_id = w.partner_id;
  return jsonb_build_object(
    'ok', true,
    'partner_email', pt.email,
    'partner_name', pt.full_name,
    'amount_kobo', w.amount_kobo,
    'reason', v_reason
  );
end;
$$;

-- 9. Strict function EXECUTE permissions
revoke all on function public.partner_public_config() from public;
grant execute on function public.partner_public_config() to anon, authenticated, service_role;

revoke all on function public.partner_register(jsonb) from public, anon;
grant execute on function public.partner_register(jsonb) to authenticated, service_role;

revoke all on function public.partner_dashboard() from public, anon;
grant execute on function public.partner_dashboard() to authenticated, service_role;

revoke all on function public.partner_request_withdrawal(bigint, text, text, text, text) from public, anon;
grant execute on function public.partner_request_withdrawal(bigint, text, text, text, text) to authenticated, service_role;

revoke all on function public.partner_payout_begin(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.partner_payout_begin(uuid, uuid, boolean) to service_role;

revoke all on function public.partner_payout_recipient(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.partner_payout_recipient(uuid, uuid, text) to service_role;

revoke all on function public.partner_payout_result(text, text, text, text) from public, anon, authenticated;
grant execute on function public.partner_payout_result(text, text, text, text) to service_role;

revoke all on function public.admin_partner_overview() from public, anon;
grant execute on function public.admin_partner_overview() to authenticated, service_role;

revoke all on function public.admin_partner_save_settings(jsonb) from public, anon;
grant execute on function public.admin_partner_save_settings(jsonb) to authenticated, service_role;

revoke all on function public.admin_partner_update(uuid, jsonb) from public, anon;
grant execute on function public.admin_partner_update(uuid, jsonb) to authenticated, service_role;

revoke all on function public.admin_partner_adjust(uuid, bigint, text) from public, anon;
grant execute on function public.admin_partner_adjust(uuid, bigint, text) to authenticated, service_role;

revoke all on function public.admin_partner_detail(uuid) from public, anon;
grant execute on function public.admin_partner_detail(uuid) to authenticated, service_role;

revoke all on function public.admin_partner_withdrawal_manual_paid(uuid, text) from public, anon;
grant execute on function public.admin_partner_withdrawal_manual_paid(uuid, text) to authenticated, service_role;

revoke all on function public.admin_partner_withdrawal_reject(uuid, text) from public, anon;
grant execute on function public.admin_partner_withdrawal_reject(uuid, text) to authenticated, service_role;
