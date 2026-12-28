-- Track all 6 AdMob formats (including app_open & rewarded_interstitial) plus impression-level estimated revenue (onPaidEvent micros).
-- Also surfaces adult personalised-ads consent counts in admin_ads_report.

alter table public.ad_daily drop constraint if exists ad_daily_format_check;
alter table public.ad_daily
  add constraint ad_daily_format_check
  check (format in ('banner', 'native', 'interstitial', 'rewarded', 'app_open', 'rewarded_interstitial'));

alter table public.ad_daily
  add column if not exists revenue_micros bigint not null default 0;

create or replace function public.ads_log(p_events jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare e jsonb;
begin
  if (select auth.uid()) is null or jsonb_typeof(p_events) <> 'array' then return; end if;
  for e in select * from jsonb_array_elements(p_events) limit 50 loop
    if e ->> 'format' not in ('banner', 'native', 'interstitial', 'rewarded', 'app_open', 'rewarded_interstitial') then continue; end if;
    insert into public.ad_daily (format, placement, impressions, clicks, revenue_micros)
    values (
      e ->> 'format',
      left(coalesce(e ->> 'placement', ''), 30),
      least(greatest(coalesce((e ->> 'impressions')::int, 0), 0), 50),
      least(greatest(coalesce((e ->> 'clicks')::int, 0), 0), 20),
      least(greatest(coalesce((e ->> 'revenue_micros')::bigint, 0), 0), 50000000)
    )
    on conflict (day, format, placement) do update
      set impressions = public.ad_daily.impressions + excluded.impressions,
          clicks = public.ad_daily.clicks + excluded.clicks,
          revenue_micros = public.ad_daily.revenue_micros + excluded.revenue_micros;
  end loop;
end;
$$;
revoke all on function public.ads_log(jsonb) from public, anon;
grant execute on function public.ads_log(jsonb) to authenticated;

create or replace function public.admin_ads_report(p_days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff(array['super_admin', 'admin']::public.staff_role[]) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'settings', (select value from public.app_settings where key = 'ads'),
    'days', coalesce((select jsonb_agg(d order by d.day desc) from (
      select day,
             sum(impressions) filter (where format = 'banner' and placement not like '%#%') as banner,
             sum(impressions) filter (where format = 'native' and placement not like '%#%') as native,
             sum(impressions) filter (where format = 'interstitial' and placement not like '%#%') as interstitial,
             sum(impressions) filter (where format = 'app_open' and placement not like '%#%') as app_open,
             sum(impressions) filter (where format in ('rewarded', 'rewarded_interstitial') and placement not like 'granted:%' and placement not like '%#%') as rewarded_shown,
             sum(impressions) filter (where format = 'rewarded' and placement like 'granted:%') as unlocks,
             sum(clicks) as clicks,
             coalesce(sum(revenue_micros), 0)::bigint as revenue_micros
      from public.ad_daily
      where day > (now() at time zone 'Africa/Lagos')::date - least(greatest(p_days, 1), 180)
      group by day) d), '[]'::jsonb),
    'unlocks', coalesce((select jsonb_object_agg(kind, n) from (
      select kind, count(*) as n
      from public.ad_rewards
      where status = 'granted' and granted_at > now() - interval '30 days'
      group by kind) k), '{}'::jsonb),
    'loads', coalesce((select jsonb_object_agg(format || ' ' || placement, n) from (
      select format, placement, sum(impressions) as n
      from public.ad_daily
      where placement like '%#%' and day > (now() at time zone 'Africa/Lagos')::date - 7
      group by format, placement) l), '{}'::jsonb),
    'consent', (select jsonb_build_object(
      'adults', count(*) filter (where birth_year is not null and extract(year from now())::int - birth_year >= 18),
      'personalised_on', count(*) filter (where ads_consent = true)
    ) from public.profiles)
  );
end;
$$;
revoke all on function public.admin_ads_report(integer) from public, anon;
grant execute on function public.admin_ads_report(integer) to authenticated;
