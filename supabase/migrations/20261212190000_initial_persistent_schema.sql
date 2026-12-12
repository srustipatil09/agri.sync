begin;

create extension if not exists pgcrypto;

create table if not exists public.markets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  commodity text not null default 'Tomato',
  transport_cost_per_kg numeric(12,3) not null default 0 check (transport_cost_per_kg >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.planning_periods (
  id uuid primary key default gen_random_uuid(),
  period_start date not null,
  period_end date not null,
  commodity text not null default 'Tomato',
  provenance text not null default 'Simulated',
  created_at timestamptz not null default now(),
  unique (period_start, period_end, commodity),
  check (period_end >= period_start)
);

create table if not exists public.market_periods (
  id uuid primary key default gen_random_uuid(),
  planning_period_id uuid not null references public.planning_periods(id) on delete restrict,
  market_id uuid not null references public.markets(id) on delete restrict,
  demand_tonnes numeric(12,3) not null check (demand_tonnes >= 0),
  external_supply_tonnes numeric(12,3) not null check (external_supply_tonnes >= 0),
  source_label text not null default 'Simulated fixture',
  created_at timestamptz not null default now(),
  unique (planning_period_id, market_id),
  check (demand_tonnes >= external_supply_tonnes)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.historical_observations (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets(id) on delete restrict,
  observed_at date not null,
  price_per_kg numeric(12,3) check (price_per_kg is null or price_per_kg >= 0),
  arrival_tonnes numeric(12,3) check (arrival_tonnes is null or arrival_tonnes >= 0),
  commodity text not null default 'Tomato',
  grade text,
  source text,
  provenance text not null default 'Historical',
  created_at timestamptz not null default now()
);

create unique index if not exists historical_observations_unique_observation
  on public.historical_observations (
    market_id,
    observed_at,
    commodity,
    coalesce(grade, '')
  );

create table if not exists public.forecast_runs (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets(id) on delete restrict,
  planning_period_id uuid references public.planning_periods(id) on delete set null,
  generated_at timestamptz not null,
  base_observation_date date not null,
  method text not null,
  provenance text not null default 'Forecast',
  created_at timestamptz not null default now()
);

create table if not exists public.forecast_points (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.forecast_runs(id) on delete cascade,
  forecast_date date not null,
  price_per_kg numeric(12,3) check (price_per_kg is null or price_per_kg >= 0),
  arrival_tonnes numeric(12,3) check (arrival_tonnes is null or arrival_tonnes >= 0),
  unique (run_id, forecast_date)
);

create table if not exists public.demand_estimates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planning_period_id uuid not null references public.planning_periods(id) on delete restrict,
  market_id uuid not null references public.markets(id) on delete restrict,
  tonnes numeric(12,3) not null check (tonnes >= 0),
  provenance text not null default 'Manual',
  updated_at timestamptz not null default now(),
  unique (owner_id, planning_period_id, market_id)
);

create table if not exists public.farmer_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planning_period_id uuid not null references public.planning_periods(id) on delete restrict,
  external_key text not null,
  name text not null,
  available_tonnes numeric(12,3) not null check (available_tonnes >= 0),
  preferred_market_id uuid not null references public.markets(id) on delete restrict,
  selling_date date not null,
  transport_cost_per_kg numeric(12,3) not null default 0 check (transport_cost_per_kg >= 0),
  other_selling_cost_per_kg numeric(12,3) not null default 0 check (other_selling_cost_per_kg >= 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, planning_period_id, external_key)
);

create table if not exists public.farmer_group_accessible_markets (
  group_id uuid not null references public.farmer_groups(id) on delete cascade,
  market_id uuid not null references public.markets(id) on delete restrict,
  primary key (group_id, market_id)
);

create table if not exists public.commitments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  group_id uuid not null references public.farmer_groups(id) on delete restrict,
  planning_period_id uuid not null references public.planning_periods(id) on delete restrict,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, group_id, planning_period_id)
);

create table if not exists public.commitment_splits (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  market_id uuid not null references public.markets(id) on delete restrict,
  tonnes numeric(12,3) not null check (tonnes > 0),
  unique (commitment_id, market_id)
);

create table if not exists public.allocation_recommendations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planning_period_id uuid not null references public.planning_periods(id) on delete restrict,
  group_id uuid not null references public.farmer_groups(id) on delete restrict,
  market_id uuid not null references public.markets(id) on delete restrict,
  tonnes numeric(12,3) not null check (tonnes >= 0),
  net_return_per_kg numeric(12,3),
  rationale text,
  provenance text not null default 'Simulated',
  created_at timestamptz not null default now(),
  unique (owner_id, planning_period_id, group_id, market_id)
);

create table if not exists public.advisory_outputs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planning_period_id uuid not null references public.planning_periods(id) on delete restrict,
  group_id uuid not null references public.farmer_groups(id) on delete restrict,
  payload jsonb not null,
  provenance text not null default 'Simulated',
  created_at timestamptz not null default now(),
  unique (owner_id, planning_period_id, group_id)
);

create table if not exists public.simulation_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  planning_period_id uuid not null references public.planning_periods(id) on delete restrict,
  participating_supply_tonnes numeric(12,3) not null check (participating_supply_tonnes >= 0),
  baseline_commitments boolean not null default true,
  provenance text not null default 'Simulated',
  created_at timestamptz not null default now()
);

create table if not exists public.simulation_metrics (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.simulation_runs(id) on delete cascade,
  strategy text not null check (strategy in ('Conventional', 'Prediction-only', 'KrishiMitra')),
  market_splits jsonb not null,
  surplus_tonnes numeric(12,3) not null default 0 check (surplus_tonnes >= 0),
  shortage_tonnes numeric(12,3) not null default 0 check (shortage_tonnes >= 0),
  fulfilment_percent numeric(12,3) check (fulfilment_percent is null or fulfilment_percent >= 0),
  oversaturated_markets integer not null default 0 check (oversaturated_markets >= 0),
  unsold_tonnes numeric(12,3) not null default 0 check (unsold_tonnes >= 0),
  unallocated_tonnes numeric(12,3) not null default 0 check (unallocated_tonnes >= 0),
  net_revenue numeric(14,2) not null,
  provenance text not null default 'Simulated',
  unique (run_id, strategy)
);

alter table public.profiles enable row level security;
alter table public.demand_estimates enable row level security;
alter table public.farmer_groups enable row level security;
alter table public.farmer_group_accessible_markets enable row level security;
alter table public.commitments enable row level security;
alter table public.commitment_splits enable row level security;
alter table public.allocation_recommendations enable row level security;
alter table public.advisory_outputs enable row level security;
alter table public.simulation_runs enable row level security;
alter table public.simulation_metrics enable row level security;
alter table public.markets enable row level security;
alter table public.planning_periods enable row level security;
alter table public.market_periods enable row level security;
alter table public.historical_observations enable row level security;
alter table public.forecast_runs enable row level security;
alter table public.forecast_points enable row level security;

drop policy if exists "Authenticated users can read profiles" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Authenticated users can read profiles" on public.profiles for select to authenticated using (id = auth.uid());
create policy "Users can insert own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users can update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Authenticated users can read markets" on public.markets;
drop policy if exists "Authenticated users can read planning periods" on public.planning_periods;
drop policy if exists "Authenticated users can read market periods" on public.market_periods;
drop policy if exists "Authenticated users can read observations" on public.historical_observations;
drop policy if exists "Authenticated users can read forecasts" on public.forecast_runs;
drop policy if exists "Authenticated users can read forecast points" on public.forecast_points;
create policy "Authenticated users can read markets" on public.markets for select to authenticated using (true);
create policy "Authenticated users can read planning periods" on public.planning_periods for select to authenticated using (true);
create policy "Authenticated users can read market periods" on public.market_periods for select to authenticated using (true);
create policy "Authenticated users can read observations" on public.historical_observations for select to authenticated using (true);
create policy "Authenticated users can read forecasts" on public.forecast_runs for select to authenticated using (true);
create policy "Authenticated users can read forecast points" on public.forecast_points for select to authenticated using (true);

drop policy if exists "Users manage own demand" on public.demand_estimates;
drop policy if exists "Users manage own groups" on public.farmer_groups;
drop policy if exists "Users manage own allocations" on public.allocation_recommendations;
drop policy if exists "Users manage own advisory" on public.advisory_outputs;
drop policy if exists "Users manage own commitments" on public.commitments;
drop policy if exists "Users manage own accessible markets" on public.farmer_group_accessible_markets;
drop policy if exists "Users manage own commitment splits" on public.commitment_splits;
drop policy if exists "Users manage own simulation runs" on public.simulation_runs;
drop policy if exists "Users manage own simulation metrics" on public.simulation_metrics;

create policy "Users manage own demand" on public.demand_estimates
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Users can read own groups" on public.farmer_groups
  for select to authenticated using (owner_id = auth.uid());
create policy "Users can insert pending own groups" on public.farmer_groups
  for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending');
create policy "Users can update own groups without changing commitment status" on public.farmer_groups
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
create policy "Users can delete own uncommitted groups" on public.farmer_groups
  for delete to authenticated using (owner_id = auth.uid());
create policy "Users manage own allocations" on public.allocation_recommendations
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Users manage own advisory" on public.advisory_outputs
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Users can read own commitments" on public.commitments
  for select to authenticated using (owner_id = auth.uid());
create policy "Users manage own accessible markets" on public.farmer_group_accessible_markets
  for all to authenticated
  using (exists (select 1 from public.farmer_groups g where g.id = group_id and g.owner_id = auth.uid()))
  with check (exists (select 1 from public.farmer_groups g where g.id = group_id and g.owner_id = auth.uid()));
create policy "Users can read own commitment splits" on public.commitment_splits
  for select to authenticated
  using (exists (select 1 from public.commitments c where c.id = commitment_id and c.owner_id = auth.uid()));
create policy "Users manage own simulation runs" on public.simulation_runs
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Users manage own simulation metrics" on public.simulation_metrics
  for all to authenticated
  using (exists (select 1 from public.simulation_runs r where r.id = run_id and r.owner_id = auth.uid()))
  with check (exists (select 1 from public.simulation_runs r where r.id = run_id and r.owner_id = auth.uid()));

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, 'Anonymous FPO session')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.guard_farmer_group_commitment_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending' then
      raise exception 'New farmer groups must start pending';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'confirmed' and exists (
      select 1
      from public.commitments c
      where c.group_id = new.id
        and c.planning_period_id = new.planning_period_id
        and c.owner_id = auth.uid()
        and c.status = 'confirmed'
    ) then
      return new;
    end if;

    if new.status = 'pending' and exists (
      select 1
      from public.commitments c
      where c.group_id = new.id
        and c.planning_period_id = new.planning_period_id
        and c.owner_id = auth.uid()
        and c.status = 'cancelled'
    ) then
      return new;
    end if;

    raise exception 'Commitment status changes must use confirmation or cancellation functions';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_farmer_group_commitment_status on public.farmer_groups;
create trigger guard_farmer_group_commitment_status
before insert or update on public.farmer_groups
for each row execute function public.guard_farmer_group_commitment_status();

create or replace function public.confirm_commitment(
  p_group_id uuid,
  p_planning_period_id uuid,
  p_splits jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid := auth.uid();
  v_group public.farmer_groups%rowtype;
  v_commitment public.commitments%rowtype;
  v_split jsonb;
  v_market_id uuid;
  v_tonnes numeric;
  v_total numeric := 0;
  v_remaining numeric;
begin
  if v_owner is null then
    raise exception 'Authentication required';
  end if;

  select * into v_group
  from public.farmer_groups
  where id = p_group_id
    and owner_id = v_owner
    and planning_period_id = p_planning_period_id
  for update;

  if not found then
    raise exception 'Group not found';
  end if;
  if p_splits is null or jsonb_typeof(p_splits) <> 'array' then
    raise exception 'Splits must be a JSON array';
  end if;

  perform mp.id
  from public.market_periods mp
  where mp.planning_period_id = p_planning_period_id
  order by mp.market_id
  for update;

  for v_split in select * from jsonb_array_elements(p_splits)
  loop
    v_market_id := (v_split->>'market_id')::uuid;
    v_tonnes := (v_split->>'tonnes')::numeric;

    if v_market_id is null or v_tonnes is null or v_tonnes <= 0 then
      raise exception 'Invalid split';
    end if;
    if (
      select count(*)
      from jsonb_array_elements(p_splits) s
      where (s->>'market_id')::uuid = v_market_id
    ) <> 1 then
      raise exception 'Duplicate market split';
    end if;
    if not exists (
      select 1
      from public.farmer_group_accessible_markets
      where group_id = p_group_id and market_id = v_market_id
    ) then
      raise exception 'Market is not accessible for this group';
    end if;

    v_total := v_total + v_tonnes;
  end loop;

  if v_total > v_group.available_tonnes then
    raise exception 'Commitment exceeds group supply';
  end if;

  for v_split in select * from jsonb_array_elements(p_splits)
  loop
    v_market_id := (v_split->>'market_id')::uuid;
    v_tonnes := (v_split->>'tonnes')::numeric;

    select mp.demand_tonnes - mp.external_supply_tonnes
    into v_remaining
    from public.market_periods mp
    where mp.planning_period_id = p_planning_period_id
      and mp.market_id = v_market_id;

    if v_remaining is null then
      raise exception 'Market capacity not found';
    end if;

    v_remaining := v_remaining - coalesce((
      select sum(cs.tonnes)
      from public.commitments c
      join public.commitment_splits cs on cs.commitment_id = c.id
      where c.planning_period_id = p_planning_period_id
        and c.status = 'confirmed'
        and cs.market_id = v_market_id
        and c.group_id <> p_group_id
    ), 0);

    if v_tonnes > v_remaining then
      raise exception 'Commitment exceeds remaining market capacity';
    end if;
  end loop;

  insert into public.commitments (
    owner_id,
    group_id,
    planning_period_id,
    status,
    confirmed_at,
    updated_at
  ) values (
    v_owner,
    p_group_id,
    p_planning_period_id,
    'confirmed',
    now(),
    now()
  )
  on conflict (owner_id, group_id, planning_period_id)
  do update set
    status = 'confirmed',
    confirmed_at = now(),
    cancelled_at = null,
    updated_at = now()
  returning * into v_commitment;

  delete from public.commitment_splits
  where commitment_id = v_commitment.id;

  for v_split in select * from jsonb_array_elements(p_splits)
  loop
    v_market_id := (v_split->>'market_id')::uuid;
    v_tonnes := (v_split->>'tonnes')::numeric;
    insert into public.commitment_splits (commitment_id, market_id, tonnes)
    values (v_commitment.id, v_market_id, v_tonnes);
  end loop;

  update public.farmer_groups
  set status = 'confirmed', updated_at = now()
  where id = p_group_id
    and owner_id = v_owner
    and planning_period_id = p_planning_period_id;

  return jsonb_build_object(
    'commitment_id', v_commitment.id,
    'status', 'confirmed'
  );
end;
$$;

create or replace function public.cancel_commitment(
  p_group_id uuid,
  p_planning_period_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid := auth.uid();
begin
  if v_owner is null then
    raise exception 'Authentication required';
  end if;

  perform g.id
  from public.farmer_groups g
  where g.id = p_group_id
    and g.owner_id = v_owner
    and g.planning_period_id = p_planning_period_id
  for update;

  update public.commitments
  set status = 'cancelled', cancelled_at = now(), updated_at = now()
  where owner_id = v_owner
    and group_id = p_group_id
    and planning_period_id = p_planning_period_id;

  update public.farmer_groups
  set status = 'pending', updated_at = now()
  where owner_id = v_owner
    and id = p_group_id
    and planning_period_id = p_planning_period_id;

  return jsonb_build_object('status', 'cancelled');
end;
$$;

grant execute on function public.confirm_commitment(uuid, uuid, jsonb) to authenticated;
grant execute on function public.cancel_commitment(uuid, uuid) to authenticated;

create index if not exists commitments_period_status_market_idx
  on public.commitment_splits (market_id, commitment_id);
create index if not exists commitments_lookup_idx
  on public.commitments (planning_period_id, status, group_id);

insert into public.markets (code, name, commodity, transport_cost_per_kg) values
  ('bengaluru', 'Bengaluru', 'Tomato', 2),
  ('mysuru', 'Mysuru', 'Tomato', 1.5),
  ('hubballi', 'Hubballi', 'Tomato', 1)
on conflict (code) do update
set name = excluded.name,
    commodity = excluded.commodity,
    transport_cost_per_kg = excluded.transport_cost_per_kg;

insert into public.planning_periods (
  period_start,
  period_end,
  commodity,
  provenance
) values (
  '2026-12-12',
  '2026-12-18',
  'Tomato',
  'Simulated'
)
on conflict (period_start, period_end, commodity) do nothing;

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
  'Simulated fixture'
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

commit;
