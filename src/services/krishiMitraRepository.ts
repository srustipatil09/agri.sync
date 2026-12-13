import { supabase } from '../lib/supabase'

export interface RepositoryStatus {
  configured: boolean
  authenticated: boolean
  error: string | null
}

export async function getAnonymousRepositoryStatus(): Promise<RepositoryStatus> {
  if (!supabase) {
    return { configured: false, authenticated: false, error: null }
  }
  const { data } = await supabase.auth.getSession()
  return {
    configured: true,
    authenticated: Boolean(data.session),
    error: null,
  }
}

export async function loadPersistentPlanningData() {
  if (!supabase) return null

  const { data: periods, error: periodsError } = await supabase
    .from('planning_periods')
    .select('id, period_start, period_end, commodity, provenance')
    .order('period_start', { ascending: false })
    .limit(1)

  if (periodsError) throw periodsError
  const period = periods?.[0]
  if (!period) return null

  const { data: marketPeriods, error: marketPeriodsError } = await supabase
    .from('market_periods')
    .select(`
      id,
      demand_tonnes,
      external_supply_tonnes,
      source_label,
      markets (id, code, name, commodity, transport_cost_per_kg)
    `)
    .eq('planning_period_id', period.id)

  if (marketPeriodsError) throw marketPeriodsError

  const { data: markets, error: marketsError } = await supabase
    .from('markets')
    .select('id, code, name, commodity, transport_cost_per_kg')
    .order('name')

  if (marketsError) throw marketsError

  return {
    period,
    marketPeriods: marketPeriods ?? [],
    markets: markets ?? [],
  }
}

export async function loadPersistentMarketObservations(marketCode: string) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('historical_observations')
    .select(`
      observed_at,
      price_per_kg,
      arrival_tonnes,
      provenance,
      source,
      markets!inner (code)
    `)
    .eq('markets.code', marketCode)
    .order('observed_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function loadPersistentForecastPoints(
  marketCode: string,
  planningPeriodId: string,
) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('forecast_runs')
    .select(`
      id,
      base_observation_date,
      method,
      provenance,
      markets!inner (code),
      forecast_points (
        forecast_date,
        price_per_kg,
        arrival_tonnes
      )
    `)
    .eq('markets.code', marketCode)
    .eq('planning_period_id', planningPeriodId)
    .order('generated_at', { ascending: false })
    .limit(1)

  if (error) throw error
  return data?.[0]?.forecast_points ?? []
}

export async function loadPersistentDemandEstimates(planningPeriodId: string) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('demand_estimates')
    .select('market_id, tonnes, provenance, updated_at')
    .eq('planning_period_id', planningPeriodId)

  if (error) throw error
  return data ?? []
}

export async function saveDemandEstimate(
  planningPeriodId: string,
  marketId: string,
  tonnes: number,
) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) throw new Error('Anonymous session is unavailable.')

  const { error } = await supabase
    .from('demand_estimates')
    .upsert({
      owner_id: session.session.user.id,
      planning_period_id: planningPeriodId,
      market_id: marketId,
      tonnes,
      provenance: 'Manual',
    }, { onConflict: 'owner_id,planning_period_id,market_id' })

  if (error) throw error
}

export async function loadPersistentGroups(planningPeriodId: string) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('farmer_groups')
    .select(`
      id,
      external_key,
      name,
      available_tonnes,
      selling_date,
      transport_cost_per_kg,
      other_selling_cost_per_kg,
      status,
      created_at,
      preferred_market_id,
      preferred_market:markets!farmer_groups_preferred_market_id_fkey (code),
      accessible_markets:farmer_group_accessible_markets (
        markets (code)
      )
    `)
    .eq('planning_period_id', planningPeriodId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function ensurePersistentGroups(planningPeriodId: string) {
  if (!supabase) return []
  const existing = await loadPersistentGroups(planningPeriodId)
  if (existing.length > 0) return existing

  const { data: markets, error: marketError } = await supabase
    .from('markets')
    .select('id, code')
  if (marketError) throw marketError

  const marketIdByCode = Object.fromEntries(
    (markets ?? []).map((market) => [market.code, market.id]),
  )

  const fixture = [
    { externalKey: 'A', name: 'Group A', tonnes: 15, preferred: 'bengaluru', transport: 2 },
    { externalKey: 'B', name: 'Group B', tonnes: 20, preferred: 'bengaluru', transport: 2 },
    { externalKey: 'C', name: 'Group C', tonnes: 10, preferred: 'bengaluru', transport: 2 },
    { externalKey: 'D', name: 'Group D', tonnes: 30, preferred: 'mysuru', transport: 1.5 },
    { externalKey: 'E', name: 'Group E', tonnes: 25, preferred: 'hubballi', transport: 1 },
  ]

  for (const group of fixture) {
    const { data: inserted, error } = await supabase
      .from('farmer_groups')
      .insert({
        planning_period_id: planningPeriodId,
        external_key: group.externalKey,
        name: group.name,
        available_tonnes: group.tonnes,
        preferred_market_id: marketIdByCode[group.preferred],
        selling_date: '2026-12-15',
        transport_cost_per_kg: group.transport,
        other_selling_cost_per_kg: 0,
        status: 'pending',
      })
      .select('id')
      .single()

    if (error) {
      if (error.code !== '23505') throw error
      continue
    }

    const accessibleRows = (markets ?? []).map((market) => ({
      group_id: inserted.id,
      market_id: market.id,
    }))
    const { error: accessError } = await supabase
      .from('farmer_group_accessible_markets')
      .insert(accessibleRows)
    if (accessError) throw accessError
  }

  return loadPersistentGroups(planningPeriodId)
}

export async function createPersistentFarmerGroup(
  planningPeriodId: string,
  input: {
    name: string
    quantity: number
    sellingDate: string
    preferredMarketId: string
    accessibleMarketIds: string[]
    transportCostPerKg: number
  },
) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) throw new Error('Anonymous session is unavailable.')

  const externalKey = `PLAN-${crypto.randomUUID().slice(0, 8)}`
  const { data: inserted, error } = await supabase
    .from('farmer_groups')
    .insert({
      owner_id: session.session.user.id,
      planning_period_id: planningPeriodId,
      external_key: externalKey,
      name: input.name.trim(),
      available_tonnes: input.quantity,
      preferred_market_id: input.preferredMarketId,
      selling_date: input.sellingDate,
      transport_cost_per_kg: input.transportCostPerKg,
      other_selling_cost_per_kg: 0,
      status: 'pending',
    })
    .select('id')
    .single()

  if (error) throw error

  const { error: accessError } = await supabase
    .from('farmer_group_accessible_markets')
    .insert(input.accessibleMarketIds.map((marketId) => ({
      group_id: inserted.id,
      market_id: marketId,
    })))
  if (accessError) throw accessError

  return { id: inserted.id, externalKey }
}

export async function persistCommitment(
  groupId: string,
  planningPeriodId: string,
  splits: { marketId: string; tonnes: number }[],
) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('confirm_commitment', {
    p_group_id: groupId,
    p_planning_period_id: planningPeriodId,
    p_splits: splits.map((split) => ({
      market_id: split.marketId,
      tonnes: split.tonnes,
    })),
  })
  if (error) throw error
}

export async function persistCancelCommitment(
  groupId: string,
  planningPeriodId: string,
) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('cancel_commitment', {
    p_group_id: groupId,
    p_planning_period_id: planningPeriodId,
  })
  if (error) throw error
}

export async function loadPersistentCommitments(planningPeriodId: string) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('commitments')
    .select(`
      id,
      group_id,
      status,
      confirmed_at,
      cancelled_at,
      farmer_groups (
        id,
        name,
        available_tonnes,
        selling_date,
        transport_cost_per_kg,
        other_selling_cost_per_kg
      ),
      commitment_splits (
        market_id,
        tonnes,
        markets (code)
      )
    `)
    .eq('planning_period_id', planningPeriodId)

  if (error) throw error
  return data ?? []
}

export async function saveAllocationRecommendations(
  planningPeriodId: string,
  allocations: {
    groupId: string
    marketId: string
    tonnes: number
    netReturnPerKg: number
    rationale: string
  }[],
) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) throw new Error('Anonymous session is unavailable.')

  const { data: groupRows, error: groupError } = await supabase
    .from('farmer_groups')
    .select('id, external_key')
    .eq('planning_period_id', planningPeriodId)
  if (groupError) throw groupError

  const groupIdByExternalKey = Object.fromEntries(
    (groupRows ?? []).map((group) => [group.external_key, group.id]),
  )

  await supabase
    .from('allocation_recommendations')
    .delete()
    .eq('planning_period_id', planningPeriodId)

  const rows = allocations
    .filter((allocation) => groupIdByExternalKey[allocation.groupId])
    .map((allocation) => ({
      owner_id: session.session.user.id,
      planning_period_id: planningPeriodId,
      group_id: groupIdByExternalKey[allocation.groupId],
      market_id: allocation.marketId,
      tonnes: allocation.tonnes,
      net_return_per_kg: allocation.netReturnPerKg,
      rationale: allocation.rationale,
      provenance: 'Simulated',
    }))

  if (rows.length > 0) {
    const { error } = await supabase.from('allocation_recommendations').insert(rows)
    if (error) throw error
  }
}

export async function saveSimulatorRun(
  planningPeriodId: string,
  participatingSupply: number,
  scenarios: {
    name: 'Conventional' | 'Prediction-only' | 'KrishiMitra'
    marketSplits: Record<string, number>
    surplus: number
    shortage: number
    fulfilment: number | null
    oversaturatedMarkets: number
    unsold: number
    unallocated: number
    netRevenue: number
  }[],
) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) throw new Error('Anonymous session is unavailable.')

  const { data: run, error: runError } = await supabase
    .from('simulation_runs')
    .insert({
      owner_id: session.session.user.id,
      planning_period_id: planningPeriodId,
      participating_supply_tonnes: participatingSupply,
      baseline_commitments: true,
      provenance: 'Simulated',
    })
    .select('id')
    .single()
  if (runError) throw runError

  const metrics = scenarios.map((scenario) => ({
    run_id: run.id,
    strategy: scenario.name,
    market_splits: scenario.marketSplits,
    surplus_tonnes: scenario.surplus,
    shortage_tonnes: scenario.shortage,
    fulfilment_percent: scenario.fulfilment,
    oversaturated_markets: scenario.oversaturatedMarkets,
    unsold_tonnes: scenario.unsold,
    unallocated_tonnes: scenario.unallocated,
    net_revenue: scenario.netRevenue,
    provenance: 'Simulated',
  }))
  const { error: metricsError } = await supabase
    .from('simulation_metrics')
    .insert(metrics)
  if (metricsError) throw metricsError
}

export async function saveAdvisory(
  planningPeriodId: string,
  advisory: unknown[],
) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) throw new Error('Anonymous session is unavailable.')
  const { data: groupRows, error: groupError } = await supabase
    .from('farmer_groups')
    .select('id, external_key')
    .eq('planning_period_id', planningPeriodId)
  if (groupError) throw groupError
  const groupIdByExternalKey = Object.fromEntries(
    (groupRows ?? []).map((group) => [group.external_key, group.id]),
  )
  const rows = advisory
    .map((item) => item as { groupId: string })
    .filter((item) => groupIdByExternalKey[item.groupId])
    .map((item) => ({
      owner_id: session.session.user.id,
      planning_period_id: planningPeriodId,
      group_id: groupIdByExternalKey[item.groupId],
      payload: item,
      provenance: 'Simulated',
    }))
  if (rows.length > 0) {
    await supabase
      .from('advisory_outputs')
      .upsert(rows, { onConflict: 'owner_id,planning_period_id,group_id' })
  }
}
