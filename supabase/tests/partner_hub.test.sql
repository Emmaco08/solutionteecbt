-- Rollback-only DB test suite for SolutionTee Partnering Hub (D-187).
-- Every test runs inside a single DO block that finishes with RAISE EXCEPTION 'RESULT ...' so zero test rows persist.
do $$
declare
  v_pass int := 0;
  v_admin uuid := gen_random_uuid();
  v_partner1 uuid := gen_random_uuid();
  v_partner2 uuid := gen_random_uuid();
  v_stu1 uuid := gen_random_uuid();
  v_stu2 uuid := gen_random_uuid();
  v_stu3 uuid := gen_random_uuid();
  v_code1 text;
  v_code2 text;
  v_res jsonb;
  v_plan public.plans;
  v_pay_id uuid;
  v_wd1 uuid;
  v_wd2 uuid;
  v_ref text;
  v_bal bigint;
  v_cnt int;
  v_err text;
  v_dev1 text := repeat('a', 64);
  v_dev2 text := repeat('b', 64);
  v_exam_id smallint;
begin
  -- Helper: create synthetic users in auth.users
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values
    (v_admin,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ph_admin_' || substr(v_admin::text,1,8) || '@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Test Admin"}', now(), now()),
    (v_partner1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ph_p1_'    || substr(v_partner1::text,1,8) || '@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Bright Stars Academy"}', now(), now()),
    (v_partner2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ph_p2_'    || substr(v_partner2::text,1,8) || '@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Excel JAMB Centre"}', now(), now()),
    (v_stu1,     '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ph_s1_'    || substr(v_stu1::text,1,8) || '@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Chinedu Okafor"}', now(), now()),
    (v_stu2,     '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ph_s2_'    || substr(v_stu2::text,1,8) || '@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Amina Bello"}', now(), now()),
    (v_stu3,     '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ph_s3_'    || substr(v_stu3::text,1,8) || '@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Tunde Ade"}', now(), now());

  insert into public.staff (user_id, role) values (v_admin, 'super_admin') on conflict do nothing;

  -- Test 1: Public config returns safe shape
  v_res := public.partner_public_config();
  assert (v_res ->> 'enabled')::boolean = true, 'T1: enabled should be true';
  assert (v_res -> 'stats' ->> 'questions')::int > 0, 'T1: questions count should be > 0';
  v_pass := v_pass + 1;

  -- Test 2: Partner 1 registers & receives mobile-compatible PREFIX-XXXX code
  perform set_config('request.jwt.claims', json_build_object('sub', v_partner1, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  v_res := public.partner_register(jsonb_build_object(
    'full_name', 'Chuka Obi', 'organization_name', 'Bright Stars Academy',
    'industry', 'school', 'heard_from', 'printed_letter'
  ));
  assert (v_res ->> 'ok')::boolean, 'T2: partner_register ok';
  v_code1 := v_res ->> 'referral_code';
  assert v_code1 ~ '^[A-Z]{2,20}-[A-Z0-9]{4}$', 'T2: code must match mobile regex: ' || coalesce(v_code1, 'null');
  assert v_res ->> 'status' = 'active', 'T2: instant active when require_approval is false';
  v_pass := v_pass + 1;

  -- Test 3: Partner 2 registers too
  perform set_config('request.jwt.claims', json_build_object('sub', v_partner2, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  v_res := public.partner_register(jsonb_build_object(
    'full_name', 'Sadiq Musa', 'organization_name', 'Excel JAMB Centre',
    'industry', 'jamb_centre', 'heard_from', 'whatsapp'
  ));
  v_code2 := v_res ->> 'referral_code';
  assert v_code2 <> v_code1, 'T3: unique codes';
  v_pass := v_pass + 1;

  -- Test 4: Self-referral is blocked
  perform set_config('request.jwt.claims', json_build_object('sub', v_partner1, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  v_err := null;
  begin
    perform public.referral_apply(v_code1);
  exception when others then v_err := sqlerrm;
  end;
  assert v_err is not null and v_err ilike '%own code%', 'T4: self-referral must fail, got: ' || coalesce(v_err, 'none');
  v_pass := v_pass + 1;

  -- Test 5: Admin configures rules (2FA required) — non-2FA rejected, 2FA succeeds
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  v_err := null;
  begin
    perform public.admin_partner_save_settings('{}'::jsonb);
  exception when others then v_err := sqlerrm;
  end;
  assert v_err is not null, 'T5a: admin without 2FA must fail';

  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  v_res := public.admin_partner_save_settings(jsonb_build_object(
    'enabled', true, 'require_approval', false, 'show_rates_public', true,
    'per_student_kobo', 150000, 'qualify_on', 'first_test',
    'min_withdrawal_kobo', 200000, 'max_daily_withdrawal_kobo', 300000,
    'payout_mode', 'paystack_auto',
    'premium_commission', jsonb_build_object('enabled', true, 'mode', 'percent', 'value', 20, 'scope', 'first_only'),
    'student_discount', jsonb_build_object('enabled', true, 'pct', 10, 'scope', 'first_only')
  ));
  assert (v_res ->> 'ok')::boolean, 'T5b: admin save settings ok';
  v_pass := v_pass + 1;

  -- Test 6: Student 1 applies Partner 1 code -> pending until device + 1 test
  perform set_config('request.jwt.claims', json_build_object('sub', v_stu1, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  v_res := public.referral_apply(v_code1);
  assert v_res ->> 'kind' = 'partner', 'T6a: recognized as partner code';
  assert (select status from public.partner_referrals where student_id = v_stu1) = 'pending', 'T6b: pending before test';

  -- Cannot apply a second code
  v_err := null;
  begin
    perform public.referral_apply(v_code2);
  exception when others then v_err := sqlerrm;
  end;
  assert v_err is not null, 'T6c: second code must fail';
  v_pass := v_pass + 1;

  -- Test 7: Student 1 checks in unique device + submits attempt -> qualifies & credits ₦1,500
  insert into public.device_accounts (device_hash, user_id, kind) values (v_dev1, v_stu1, 'android');
  select id into v_exam_id from public.exam_bodies limit 1;
  insert into public.attempts (id, user_id, exam_id, mode, status, question_ids, started_at, submitted_at, time_used_s, server_score)
  values (gen_random_uuid(), v_stu1, v_exam_id, 'quick', 'submitted', array[gen_random_uuid()], now() - interval '2 min', now(), 120, '{}');
  assert (select status from public.partner_referrals where student_id = v_stu1) = 'qualified', 'T7a: student 1 should qualify after test';
  assert private.partner_balance(v_partner1) = 150000, 'T7b: partner 1 balance should be 150000 kobo, got ' || private.partner_balance(v_partner1);
  v_pass := v_pass + 1;

  -- Test 8: Duplicate device blocked for normal partner (stu2 shares v_dev1 with stu1)
  perform set_config('request.jwt.claims', json_build_object('sub', v_stu2, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  perform public.referral_apply(v_code1);
  insert into public.device_accounts (device_hash, user_id, kind) values (v_dev1, v_stu2, 'android');
  insert into public.attempts (id, user_id, exam_id, mode, status, question_ids, started_at, submitted_at, time_used_s, server_score)
  values (gen_random_uuid(), v_stu2, v_exam_id, 'quick', 'submitted', array[gen_random_uuid()], now() - interval '2 min', now(), 120, '{}');
  assert (select status from public.partner_referrals where student_id = v_stu2) = 'blocked', 'T8: duplicate device must be blocked on non-trusted partner';
  assert private.partner_balance(v_partner1) = 150000, 'T8b: blocked student earns 0';
  v_pass := v_pass + 1;

  -- Test 9: Trusted Centre allows shared device! (Admin marks partner2 trusted_centre = true)
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  perform public.admin_partner_update(v_partner2, jsonb_build_object('trusted_centre', true));
  perform set_config('request.jwt.claims', json_build_object('sub', v_stu3, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  perform public.referral_apply(v_code2);
  insert into public.device_accounts (device_hash, user_id, kind) values (v_dev1, v_stu3, 'android');
  insert into public.attempts (id, user_id, exam_id, mode, status, question_ids, started_at, submitted_at, time_used_s, server_score)
  values (gen_random_uuid(), v_stu3, v_exam_id, 'quick', 'submitted', array[gen_random_uuid()], now() - interval '2 min', now(), 120, '{}');
  assert (select status from public.partner_referrals where student_id = v_stu3) = 'qualified', 'T9: trusted centre allows shared device';
  assert private.partner_balance(v_partner2) = 150000, 'T9b: partner 2 credited 150000';
  v_pass := v_pass + 1;

  -- Test 10: Mini-Feature 2 (Student 10% discount in private.price)
  select * into v_plan from public.plans where is_active = true order by price_kobo asc limit 1;
  v_res := private.price(v_stu1, v_plan, null);
  assert (v_res ->> 'discount_kobo')::int = round(v_plan.price_kobo * 0.10)::int, 'T10a: expected 10% partner discount, got ' || (v_res ->> 'discount_kobo');
  assert (v_res ->> 'label') ilike '%Partner referral discount%', 'T10b: label mentions Partner referral discount';
  v_pass := v_pass + 1;

  -- Test 11: Mini-Feature 1 (Premium 20% commission on net paid + automatic refund clawback)
  insert into public.payments (user_id, provider, plan_id, reference, list_kobo, discount_kobo, amount_kobo, status)
  values (v_stu1, 'paystack', v_plan.id, 'st_test_' || substr(md5(gen_random_uuid()::text), 1, 14),
          v_plan.price_kobo, round(v_plan.price_kobo * 0.10)::int,
          v_plan.price_kobo - round(v_plan.price_kobo * 0.10)::int, 'pending')
  returning id into v_pay_id;
  update public.payments set status = 'success' where id = v_pay_id;
  v_bal := private.partner_balance(v_partner1);
  assert v_bal = 150000 + round((v_plan.price_kobo - round(v_plan.price_kobo * 0.10)::int) * 0.20)::int,
    'T11a: expected signup + 20% net commission, got ' || v_bal;

  -- Refund triggers clawback
  update public.payments set status = 'refunded' where id = v_pay_id;
  assert private.partner_balance(v_partner1) = 150000, 'T11b: refund must claw back commission to 150000, got ' || private.partner_balance(v_partner1);
  v_pass := v_pass + 1;

  -- Test 12: Withdrawal min check, daily max check, atomic hold, and failed Paystack transfer auto-refund
  -- Add 250000 admin bonus so partner1 has 400000 (₦4,000); min is 200000 (₦2,000), max/day is 300000 (₦3,000)
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  perform public.admin_partner_adjust(v_partner1, 250000, 'Test topup');
  assert private.partner_balance(v_partner1) = 400000, 'T12a: balance 400000';

  perform set_config('request.jwt.claims', json_build_object('sub', v_partner1, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  -- Below min must fail
  v_err := null;
  begin
    perform public.partner_request_withdrawal(100000, '058', 'GTBank', '0123456789', 'CHUKA OBI');
  exception when others then v_err := sqlerrm;
  end;
  assert v_err is not null and v_err ilike '%Minimum%', 'T12b: below min rejected';

  -- Above daily max must fail
  v_err := null;
  begin
    perform public.partner_request_withdrawal(350000, '058', 'GTBank', '0123456789', 'CHUKA OBI');
  exception when others then v_err := sqlerrm;
  end;
  assert v_err is not null and v_err ilike '%daily withdrawal limit%', 'T12c: above daily max rejected';

  -- Valid withdrawal of 250000 succeeds and atomically holds funds
  v_res := public.partner_request_withdrawal(250000, '058', 'GTBank', '0123456789', 'CHUKA OBI');
  v_wd1 := (v_res ->> 'withdrawal_id')::uuid;
  assert private.partner_balance(v_partner1) = 150000, 'T12d: balance held to 150000';

  -- Payout begin + Paystack failure refunds ledger automatically
  v_res := public.partner_payout_begin(v_wd1, v_partner1, true);
  assert (v_res ->> 'ok')::boolean, 'T12e: payout_begin ok';
  v_ref := v_res ->> 'ref';
  assert v_ref like 'pt_%', 'T12f: pt_ reference prefix';
  perform public.partner_payout_result(v_ref, 'failed', 'TRF_TEST', 'Bank declined');
  assert (select status from public.partner_withdrawals where id = v_wd1) = 'failed', 'T12g: withdrawal failed';
  assert private.partner_balance(v_partner1) = 400000, 'T12h: failed transfer must auto-refund to 400000, got ' || private.partner_balance(v_partner1);
  v_pass := v_pass + 1;

  -- Test 13: Re-request withdrawal + Admin manual reject refunds balance; Partner 1 dashboard masks student email
  v_res := public.partner_request_withdrawal(200000, '058', 'GTBank', '0123456789', 'CHUKA OBI');
  v_wd2 := (v_res ->> 'withdrawal_id')::uuid;
  assert private.partner_balance(v_partner1) = 200000, 'T13a: balance 200000 after hold';
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  perform public.admin_partner_withdrawal_reject(v_wd2, 'Please verify bank name');
  assert private.partner_balance(v_partner1) = 400000, 'T13b: admin reject refunds balance to 400000';

  perform set_config('request.jwt.claims', json_build_object('sub', v_partner1, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  v_res := public.partner_dashboard();
  assert (v_res -> 'referrals' -> 0 ->> 'email_masked') like '%***@%', 'T13c: student email masked on partner dashboard';
  v_pass := v_pass + 1;

  -- Test 14: RLS isolation — Partner 1 cannot see Partner 2's rows under authenticated role
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', v_partner1, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  select count(*) into v_cnt from public.partners where user_id = v_partner2;
  assert v_cnt = 0, 'T14a: RLS must hide other partners';
  select count(*) into v_cnt from public.partner_referrals where partner_id = v_partner2;
  assert v_cnt = 0, 'T14b: RLS must hide other partners referrals';
  select count(*) into v_cnt from public.partner_ledger where partner_id = v_partner2;
  assert v_cnt = 0, 'T14c: RLS must hide other partners ledger';
  v_pass := v_pass + 1;

  raise exception 'RESULT PASS %/14', v_pass;
end;
$$;
