-- Fix AdMob rewarded ad unlocking when SSV is delayed/unconfigured and harden SSV transaction_id handling.
-- SSV remains primary whenever Google's callback arrives; if SSV has not arrived after a short wait on a
-- real ad view (client only polls ad_reward_status after onUserEarnedReward fires), ad_reward_status falls
-- back to guarded server-side grant ('sdk') enforcing all daily caps, watch_block rules, and cooldowns,
-- unless app_settings.ads.require_ssv is explicitly set to true.

alter table public.ad_rewards add column if not exists first_polled_at timestamptz;

alter table public.ad_rewards drop constraint if exists ad_rewards_via_check;
alter table public.ad_rewards add constraint ad_rewards_via_check check (via in ('ssv', 'test', 'sdk'));

create or replace function private.ad_reward_apply(p_nonce uuid, p_user uuid, p_tx text, p_unit text, p_via text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.ad_rewards;
  s jsonb;
  rule jsonb;
  v_need integer;
  v_count integer;
  v_done boolean := true;
  v_tx text := nullif(trim(coalesce(p_tx, '')), '');
  v_unit text := nullif(trim(coalesce(p_unit, '')), '');
begin
  select * into r from public.ad_rewards where id = p_nonce for update;
  if not found or r.user_id <> p_user then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  if r.status in ('granted', 'counted') then return jsonb_build_object('ok', true, 'already', true); end if;
  if private.is_banned(p_user) then return jsonb_build_object('ok', false, 'why', 'banned'); end if;
  if v_tx is not null and exists (select 1 from public.ad_rewards x where x.transaction_id = v_tx and x.id <> p_nonce) then
    return jsonb_build_object('ok', true, 'already', true);
  end if;
  if r.created_at < now() - interval '2 hours' then
    update public.ad_rewards set status = 'expired' where id = p_nonce;
    return jsonb_build_object('ok', false, 'why', 'expired');
  end if;
  select value -> 'rewards' into s from public.app_settings where key = 'ads';
  s := coalesce(s, '{}'::jsonb);
  rule := private.reward_rule(r.kind, coalesce(r.ref, ''));
  if r.kind in ('xp', 'year', 'item') then
    v_need := greatest(coalesce((rule ->> 'need')::int, 1), 1);
    insert into public.ad_progress as p (user_id, kind, ref, count) values (p_user, r.kind, coalesce(r.ref, ''), 1)
    on conflict (user_id, kind, ref) do update set count = p.count + 1, updated_at = now()
    returning count into v_count;
    v_done := v_count >= v_need;
    if v_done then
      update public.ad_progress set count = 0, updated_at = now()
      where user_id = p_user and kind = r.kind and ref = coalesce(r.ref, '');
    end if;
  end if;
  if v_done then
    if r.kind = 'ai_prompts' then
      insert into public.ai_usage as u (user_id, day, used) values (p_user, private.ai_day(), -coalesce((s ->> 'ai_prompts')::int, 2))
      on conflict (user_id, day) do update set used = u.used - coalesce((s ->> 'ai_prompts')::int, 2);
    elsif r.kind = 'streak_freeze' then
      update public.profiles set streak_freezes = least(streak_freezes + coalesce((s ->> 'streak_freeze')::int, 1), 2) where id = p_user;
    elsif r.kind = 'xp' then
      perform private.xp_add(p_user, greatest(coalesce((s ->> 'xp_amount')::int, 5), 1), 'bought', 'ad_reward', p_nonce::text, 'ad:' || p_nonce, false);
    end if;
  end if;
  update public.ad_rewards set status = case when v_done then 'granted' else 'counted' end, granted_at = now(),
         transaction_id = v_tx, ad_unit = v_unit, via = p_via,
         expires_at = case when not v_done or r.kind not in ('note', 'year', 'item') then null
                           else now() + make_interval(mins => coalesce((rule ->> 'minutes')::int, 60)) end
  where id = p_nonce;
  insert into public.ad_daily (format, placement, impressions) values ('rewarded', 'granted:' || r.kind, 1)
  on conflict (day, format, placement) do update set impressions = public.ad_daily.impressions + 1;
  return jsonb_build_object('ok', true, 'done', v_done, 'count', v_count, 'need', v_need);
end;
$$;

create or replace function public.ad_reward_status(p_nonce uuid, p_test_claim boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.ad_rewards;
  v_uid uuid := (select auth.uid());
  v_ads jsonb;
  v_test boolean;
  v_require_ssv boolean;
  v_cfg jsonb;
  v_count integer;
begin
  if v_uid is null then return jsonb_build_object('status', 'missing'); end if;
  select * into r from public.ad_rewards where id = p_nonce and user_id = v_uid for update;
  if not found then return jsonb_build_object('status', 'missing'); end if;
  if r.status = 'pending' then
    select coalesce(value, '{}'::jsonb) into v_ads from public.app_settings where key = 'ads';
    v_test := coalesce((v_ads ->> 'test_mode')::boolean, true);
    v_require_ssv := coalesce((v_ads ->> 'require_ssv')::boolean, false);
    if p_test_claim and v_test then
      perform private.ad_reward_apply(p_nonce, r.user_id, 'test:' || p_nonce, null, 'test');
      select * into r from public.ad_rewards where id = p_nonce;
    elsif not v_test and not v_require_ssv then
      if r.first_polled_at is null then
        -- Give AdMob's server-side verification callback a short head start before falling back.
        update public.ad_rewards set first_polled_at = now() where id = p_nonce;
      elsif now() - r.first_polled_at >= interval '3.5 seconds'
            and now() - r.created_at >= interval '8 seconds'
            and r.created_at > now() - interval '15 minutes'
            and not exists (
              select 1 from public.ad_rewards x
              where x.user_id = v_uid and x.via = 'sdk' and x.granted_at > now() - interval '10 seconds'
            ) then
        v_cfg := public.ads_config();
        if coalesce((v_cfg ->> 'on')::boolean, false)
           and coalesce((v_cfg ->> 'rewarded_left')::int, 0) > 0
           and (r.kind <> 'xp' or coalesce((v_cfg ->> 'xp_left')::int, 0) > 0)
           and private.watch_block(r.kind, coalesce(r.ref, '')) is null then
          perform private.ad_reward_apply(p_nonce, r.user_id, 'sdk:' || p_nonce, null, 'sdk');
          select * into r from public.ad_rewards where id = p_nonce;
        end if;
      end if;
    end if;
  end if;
  select p.count into v_count from public.ad_progress p where p.user_id = r.user_id and p.kind = r.kind and p.ref = coalesce(r.ref, '');
  return jsonb_build_object(
    'status', r.status,
    'kind', r.kind,
    'ref', r.ref,
    'expires_at', r.expires_at,
    'count', coalesce(v_count, 0),
    'need', case when r.kind in ('xp', 'year', 'item') then (private.reward_rule(r.kind, coalesce(r.ref, '')) ->> 'need')::int end
  );
end;
$$;
