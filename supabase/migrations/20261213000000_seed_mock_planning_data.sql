begin;

-- Explicit demonstration seed: these rows must never be presented as verified
-- historical or live agricultural observations.

insert into public.planning_periods (
  period_start,
  period_end,
  commodity,
  provenance
)
values (
  '2026-12-12',
  '2026-12-18',
  'Tomato',
  'Simulated'
)
on conflict (period_start, period_end, commodity) do update
set provenance = excluded.provenance;

insert into public.market_periods (
  planning_period_id,
  market_id,
  demand_tonnes,
  external_supply_tonnes,
  source_label
)
select
  p.id,
  m.id,
  v.demand_tonnes,
  v.external_supply_tonnes,
  'KrishiMitra mock fixture - not measured'
from public.planning_periods p
cross join (
  values
    ('bengaluru', 100::numeric, 60::numeric),
    ('mysuru', 80::numeric, 45::numeric),
    ('hubballi', 50::numeric, 25::numeric)
) v(code, demand_tonnes, external_supply_tonnes)
join public.markets m on m.code = v.code
where p.period_start = '2026-12-12'
  and p.period_end = '2026-12-18'
  and p.commodity = 'Tomato'
on conflict (planning_period_id, market_id) do update
set demand_tonnes = excluded.demand_tonnes,
    external_supply_tonnes = excluded.external_supply_tonnes,
    source_label = excluded.source_label;

insert into public.historical_observations (
  market_id,
  observed_at,
  price_per_kg,
  arrival_tonnes,
  commodity,
  grade,
  source,
  provenance
)
select m.id,
       ('2026-12-12'::date - (8 - p.ordinality::integer)),
       p.price,
       a.arrival,
       'Tomato',
       'Mock fixture',
       'KrishiMitra mock fixture - not verified',
       'Simulated'
from public.markets m
cross join lateral unnest(
  case m.code
    when 'bengaluru' then array[27.2,27.8,28.1,27.6,29.2,28.8,29.4,30.0]::numeric[]
    when 'mysuru' then array[24.8,25.1,25.6,25.2,25.9,26.2,25.8,26.0]::numeric[]
    when 'hubballi' then array[23.4,23.7,23.5,24.1,23.9,24.3,24.1,24.0]::numeric[]
  end
) with ordinality as p(price, ordinality)
join lateral unnest(
  case m.code
    when 'bengaluru' then array[56,58,61,57,64,62,60,60]::numeric[]
    when 'mysuru' then array[42,43,44,43,46,47,46,45]::numeric[]
    when 'hubballi' then array[23,24,25,24,26,27,26,25]::numeric[]
  end
) with ordinality as a(arrival, ordinality) on a.ordinality = p.ordinality
where m.code in ('bengaluru','mysuru','hubballi')
on conflict do nothing;

delete from public.forecast_runs r
using public.planning_periods p
where r.planning_period_id = p.id
  and r.provenance = 'Forecast'
  and r.method = 'Deterministic trailing average'
  and p.period_start = '2026-12-12'
  and p.period_end = '2026-12-18'
  and p.commodity = 'Tomato';

insert into public.forecast_runs (
  market_id,
  planning_period_id,
  generated_at,
  base_observation_date,
  method,
  provenance
)
select
  m.id,
  p.id,
  '2026-12-12T00:00:00Z',
  '2026-12-12',
  'Deterministic trailing average',
  'Forecast'
from public.markets m
cross join public.planning_periods p
where m.code in ('bengaluru','mysuru','hubballi')
  and p.period_start = '2026-12-12'
  and p.period_end = '2026-12-18'
  and p.commodity = 'Tomato'
on conflict do nothing;

insert into public.forecast_points (
  run_id,
  forecast_date,
  price_per_kg,
  arrival_tonnes
)
select
  r.id,
  ('2026-12-13'::date + ((p.ordinality::integer - 1))),
  p.price,
  a.arrival
from public.forecast_runs r
join public.markets m on m.id = r.market_id
cross join lateral unnest(
  case m.code
    when 'bengaluru' then array[30.4,30.1,29.8,29.5,29.2,28.9,28.6]::numeric[]
    when 'mysuru' then array[26.2,26.0,25.8,25.7,25.5,25.3,25.1]::numeric[]
    when 'hubballi' then array[24.1,24.0,23.9,23.8,23.7,23.6,23.5]::numeric[]
  end
) with ordinality as p(price, ordinality)
join lateral unnest(
  case m.code
    when 'bengaluru' then array[62,58,55,53,52,51,50]::numeric[]
    when 'mysuru' then array[46,44,43,42,41,40,39]::numeric[]
    when 'hubballi' then array[27,26,25,24,24,23,23]::numeric[]
  end
) with ordinality as a(arrival, ordinality) on a.ordinality = p.ordinality
on conflict do nothing;

do $$
declare
  v_observation_count integer;
  v_forecast_run_count integer;
  v_forecast_point_count integer;
begin
  select count(*)::integer into v_observation_count
  from public.historical_observations
  where provenance = 'Simulated';

  select count(*)::integer into v_forecast_run_count
  from public.forecast_runs
  where provenance = 'Forecast'
    and planning_period_id = (
      select id
      from public.planning_periods
      where period_start = '2026-12-12'
        and period_end = '2026-12-18'
        and commodity = 'Tomato'
    );

  select count(*)::integer into v_forecast_point_count
  from public.forecast_points fp
  join public.forecast_runs fr on fr.id = fp.run_id
  where fr.planning_period_id = (
    select id
    from public.planning_periods
    where period_start = '2026-12-12'
      and period_end = '2026-12-18'
      and commodity = 'Tomato'
  );

  if v_observation_count <> 24 then
    raise exception 'Mock observation seed count mismatch: found %, expected exactly 24',
      v_observation_count;
  end if;
  if v_forecast_run_count <> 3 then
    raise exception 'Mock forecast run seed count mismatch: found %, expected exactly 3',
      v_forecast_run_count;
  end if;
  if v_forecast_point_count <> 21 then
    raise exception 'Mock forecast point seed count mismatch: found %, expected exactly 21',
      v_forecast_point_count;
  end if;
end;
$$;

commit;
