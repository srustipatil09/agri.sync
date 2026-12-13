import { useEffect, useMemo, useState } from 'react'
import { mockFixtureNote, mockGroups, mockMarkets, type FarmerGroup, type MarketName } from './data/mockFixtures'
import type { AllocationSegment, Commitment, Market } from './types/domain'
import {
  allocateGroups,
  buildAdvisory,
  calculateSimulator,
  calculateSupplyDemand,
  calculateSevenDayTrend,
  classifyOversaturation,
  classifyRisk,
  calculateCapacityUtilization,
  cancelCommitment,
  confirmCommitment,
  reviseCommitment,
  createBaselineSession,
  validateManualOverride,
} from './utils/calculations'
import { generateSevenDayForecast } from './utils/forecastEngine'
import {
  ensurePersistentGroups,
  createPersistentFarmerGroup,
  loadPersistentCommitments,
  loadPersistentDemandEstimates,
  loadPersistentMarketObservations,
  loadPersistentPlanningData,
  loadPersistentForecastPoints,
  persistCancelCommitment,
  persistCommitment,
  saveDemandEstimate,
  saveAllocationRecommendations,
  saveSimulatorRun,
  saveAdvisory,
} from './services/krishiMitraRepository'
import { ensureAnonymousSession } from './lib/supabase'

type ScreenId = 'market' | 'prediction' | 'allocation' | 'simulator' | 'advisory' | 'history'

const navItems: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'market', label: 'Market Intelligence', icon: 'M3 3h18v18H3zM7 16l3-4 3 2 4-6' },
  { id: 'prediction', label: 'Prediction & Risk', icon: 'M4 18V8m5 10V5m5 13v-7m5 7V3' },
  { id: 'allocation', label: 'Collective Allocation', icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' },
  { id: 'simulator', label: 'Impact Simulator', icon: 'M3 3h18v18H3zM8 16V9m4 7V5m4 11v-4' },
  { id: 'advisory', label: 'Advisory Summary', icon: 'M14 2H6a2 2 0 0 0-2 2v16h16V8zm0 0v6h6M8 13h8M8 17h8' },
  { id: 'history', label: 'My Selling History', icon: 'M3 12a9 9 0 1 0 3-6.7M3 3v6h6M12 7v5l3 2' },
]

const screenSubtitles: Record<ScreenId, string> = {
  market: 'Compare the selected market, recent mock prices, arrivals, and remaining demand.',
  prediction: 'Review seven-day mock forecasts, risk, and your demand estimate.',
  allocation: 'Confirm or revise coordinated tonnes and keep market capacity in bounds.',
  simulator: 'Compare conventional, independent, and coordinated selling scenarios.',
  advisory: 'See the current commitment, market, risk, and unresolved produce for each group.',
  history: 'Review actual saved commitments and revise or cancel them.',
}

function Icon({ path, size = 20 }: { path: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

function PriceChart({ values, forecast = false }: { values: number[]; forecast?: boolean }) {
  if (values.length === 0) {
    return <div className="alert-banner" role="status">Forecast unavailable: insufficient mock historical baseline.</div>
  }
  const min = Math.min(...values) - 1
  const max = Math.max(...values) + 1
  const points = values.map((value, index) => `${index * (280 / Math.max(1, values.length - 1)) + 10},${110 - ((value - min) / (max - min)) * 92}`).join(' ')
  return (
    <svg className="w-full h-32" viewBox="0 0 300 120" role="img" aria-label={forecast ? 'Seven-day mock forecast chart' : 'Historical mock price chart'}>
      <line x1="10" y1="110" x2="290" y2="110" stroke="#BFCABA" />
      <polyline points={points} fill="none" stroke={forecast ? '#4E342E' : '#2E7D32'} strokeWidth="3" strokeDasharray={forecast ? '7 5' : undefined} />
    </svg>
  )
}

function Header({ title, subtitle, onMenu }: { title: string; subtitle: string; onMenu: () => void }) {
  return (
    <header className="bg-white border-b border-light-outline-variant px-4 py-2 lg:hidden sticky top-0 z-30 flex items-center gap-3">
      <button className="icon-button" onClick={onMenu} aria-label="Open navigation"><Icon path="M4 6h16M4 12h16M4 18h16" /></button>
      <div><h1 className="font-heading text-base font-bold">{title}</h1><p className="text-xs text-light-outline">{subtitle}</p></div>
    </header>
  )
}

function ScreenLabel({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-full px-2 py-1 text-xs font-semibold bg-light-surface-high text-light-on-surface border border-light-outline-variant">{children}</span>
}

export default function App() {
  const [active, setActive] = useState<ScreenId>('market')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedMarket, setSelectedMarket] = useState<MarketName>('Bengaluru')
  const [groups, setGroups] = useState<FarmerGroup[]>(mockGroups.map((group) => ({ ...group })))
  const [commitments, setCommitments] = useState<Commitment[]>([])
  const [demand, setDemand] = useState<number | null>(100)
  const [demandInput, setDemandInput] = useState('100')
  const [demandError, setDemandError] = useState('')
  const [supply, setSupply] = useState(100)
  const [revisionQuantities, setRevisionQuantities] = useState<Record<string, number>>({})
  const [notice, setNotice] = useState('')
  const [workflowExpanded, setWorkflowExpanded] = useState(true)
  const [marketFixtures, setMarketFixtures] = useState<Market[]>(mockMarkets.map((market) => ({ ...market })))
  const [planningPeriodId, setPlanningPeriodId] = useState<string | null>(null)
  const [marketIds, setMarketIds] = useState<Partial<Record<MarketName, string>>>({})
  const [persistentGroupIds, setPersistentGroupIds] = useState<Partial<Record<string, string>>>({})
  const [databaseStatus, setDatabaseStatus] = useState<'connecting' | 'persistent' | 'fallback'>('connecting')
  const [historicalDatabaseCount, setHistoricalDatabaseCount] = useState(0)
  const [forecastDatabaseCount, setForecastDatabaseCount] = useState(0)
  const [planOpen, setPlanOpen] = useState(false)
  const [planSaving, setPlanSaving] = useState(false)
  const [planErrors, setPlanErrors] = useState<Record<string, string>>({})
  const [planName, setPlanName] = useState('')
  const [planQuantity, setPlanQuantity] = useState('')
  const [planSellingDate, setPlanSellingDate] = useState('')
  const [planPreferredMarket, setPlanPreferredMarket] = useState<MarketName>('Bengaluru')
  const [planAccessibleMarkets, setPlanAccessibleMarkets] = useState<MarketName[]>(['Bengaluru', 'Mysuru', 'Hubballi'])
  const [planTransportCost, setPlanTransportCost] = useState('2')
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [historyRows, setHistoryRows] = useState<Array<{
    commitmentId: string
    groupId: string
    groupName: string
    crop: 'Tomato'
    market: MarketName
    marketId: string
    quantity: number
    sellingDate: string
    estimatedNetRevenue: number
    status: 'confirmed' | 'cancelled'
  }>>([])

  useEffect(() => {
    let active = true

    async function initialiseDatabase() {
      try {
        const anonymous = await ensureAnonymousSession()
        if (!anonymous.configured) {
          if (active) setDatabaseStatus('fallback')
          return
        }
        if (!anonymous.session) throw anonymous.error ?? new Error('Anonymous authentication unavailable.')

        const planning = await loadPersistentPlanningData()
        if (!planning) throw new Error('No persistent planning period is available.')
        if (!active) return

        setPlanningPeriodId(planning.period.id)
        setDatabaseStatus('persistent')

        const nextIds: Partial<Record<MarketName, string>> = {}
        planning.markets.forEach((market) => {
          if (market.code === 'bengaluru') nextIds.Bengaluru = market.id
          if (market.code === 'mysuru') nextIds.Mysuru = market.id
          if (market.code === 'hubballi') nextIds.Hubballi = market.id
        })
        setMarketIds(nextIds)

        let loadedHistoricalRows = 0
        let loadedForecastRows = 0
        const nextFixtures = await Promise.all(mockMarkets.map(async (fixture) => {
          const code = fixture.name === 'Bengaluru' ? 'bengaluru' : fixture.name === 'Mysuru' ? 'mysuru' : 'hubballi'
          const marketPeriod = planning.marketPeriods.find((period) => {
            const market = period.markets as { code?: string } | undefined
            return market?.code === code
          })
          const observations = await loadPersistentMarketObservations(code)
          const forecastPoints = await loadPersistentForecastPoints(code, planning.period.id)
          loadedHistoricalRows += observations.length
          loadedForecastRows += forecastPoints.length
          const historicalPrices = observations
            .map((observation) => Number(observation.price_per_kg))
            .filter((value) => Number.isFinite(value) && value > 0)
          const historicalArrivals = observations
            .map((observation) => Number(observation.arrival_tonnes))
            .filter((value) => Number.isFinite(value) && value >= 0)

          const prices = forecastPoints
            .map((point) => Number(point.price_per_kg))
            .filter((value) => Number.isFinite(value) && value >= 0)
          const arrivals = forecastPoints
            .map((point) => Number(point.arrival_tonnes))
            .filter((value) => Number.isFinite(value) && value >= 0)
          const latestObservation = observations.at(-1)

          return {
            ...fixture,
            latestPrice: {
              ...fixture.latestPrice,
              value: latestObservation?.price_per_kg !== null && latestObservation?.price_per_kg !== undefined
                ? Number(latestObservation.price_per_kg)
                : fixture.latestPrice.value,
            },
            latestArrival: {
              ...fixture.latestArrival,
              value: latestObservation?.arrival_tonnes !== null && latestObservation?.arrival_tonnes !== undefined
                ? Number(latestObservation.arrival_tonnes)
                : fixture.latestArrival.value,
            },
            demand: {
              ...fixture.demand,
              value: marketPeriod ? Number(marketPeriod.demand_tonnes) : fixture.demand.value,
            },
            externalSupply: {
              ...fixture.externalSupply,
              value: marketPeriod ? Number(marketPeriod.external_supply_tonnes) : fixture.externalSupply.value,
            },
            historicalPrices: historicalPrices.length > 0 ? historicalPrices : fixture.historicalPrices,
            historicalArrivals: historicalArrivals.length > 0 ? historicalArrivals : fixture.historicalArrivals,
            latestObservationDate: latestObservation?.observed_at
              ? String(latestObservation.observed_at)
              : fixture.latestObservationDate,
            forecastPrices: prices.length === 7
              ? { provenance: 'Forecast' as const, value: prices, limitation: 'Stored mock forecast - not verified.' }
              : fixture.forecastPrices,
            forecastArrivals: arrivals.length === 7
              ? { provenance: 'Forecast' as const, value: arrivals, limitation: 'Stored mock arrival forecast - not demand.' }
              : fixture.forecastArrivals,
          }
        }))

        if (!active) return
        setMarketFixtures(nextFixtures)
        setHistoricalDatabaseCount(loadedHistoricalRows)
        setForecastDatabaseCount(loadedForecastRows)

        const demandRows = await loadPersistentDemandEstimates(planning.period.id)
        const bengaluruId = nextIds.Bengaluru
        const persistedDemand = demandRows.find((row) => row.market_id === bengaluruId)
        if (persistedDemand) {
          setDemand(Number(persistedDemand.tonnes))
          setDemandInput(String(persistedDemand.tonnes))
        }

        const persistentGroups = await ensurePersistentGroups(planning.period.id)
        const commitments = await loadPersistentCommitments(planning.period.id)
        const nextLocalGroups = [...persistentGroups]
          .sort((a, b) => {
            const aPlan = String(a.external_key).startsWith('PLAN-')
            const bPlan = String(b.external_key).startsWith('PLAN-')
            if (aPlan !== bPlan) return aPlan ? -1 : 1
            return String(a.created_at ?? '').localeCompare(String(b.created_at ?? ''))
          })
          .map((group) => {
          const externalKey = String(group.external_key)
          const preferredCode = (group.preferred_market as { code?: string })?.code
            ?? (Array.isArray(group.preferred_market) ? group.preferred_market[0]?.code : undefined)
          const preferredMarket: MarketName = preferredCode === 'mysuru'
            ? 'Mysuru'
            : preferredCode === 'hubballi'
              ? 'Hubballi'
              : 'Bengaluru'
          const accessibleMarkets = (group.accessible_markets as Array<{ markets?: { code?: string } }>)
            .map((entry) => entry.markets?.code)
          const mappedAccessible = accessibleMarkets.map((code) => code === 'mysuru'
            ? 'Mysuru'
            : code === 'hubballi'
              ? 'Hubballi'
              : 'Bengaluru')
          const commitment = commitments.find((item) => item.group_id === group.id)
          const confirmedSplits: AllocationSegment[] = (commitment?.commitment_splits as Array<{ market_id: string; tonnes: number; markets?: { code?: string } }> | undefined)
            ?.map((split) => ({
              market: split.markets?.code === 'mysuru'
                ? 'Mysuru'
                : split.markets?.code === 'hubballi'
                  ? 'Hubballi'
                  : 'Bengaluru',
              quantity: Number(split.tonnes),
            })) ?? []
          const confirmedMarket: MarketName | undefined = confirmedSplits[0]?.market
          return {
            id: externalKey,
            name: String(group.name),
            quantity: Number(group.available_tonnes),
            preferredMarket,
            accessibleMarkets: Array.from(new Set(mappedAccessible)),
            sellingDate: '15 Dec 2026',
            transportCostPerKg: Number(group.transport_cost_per_kg),
            otherSellingCostPerKg: Number(group.other_selling_cost_per_kg),
            status: commitment?.status === 'confirmed' ? 'Confirmed' as const : 'Pending' as const,
            confirmedMarket,
            confirmedQuantity: confirmedSplits.reduce((sum, split) => sum + split.quantity, 0),
            confirmedSplits,
          }
        })
        if (!active) return
        setGroups(nextLocalGroups)
        setPersistentGroupIds(Object.fromEntries(persistentGroups.map((group) => [String(group.external_key), String(group.id)])))
      } catch (error) {
        if (active) {
          setDatabaseStatus('fallback')
          setNotice(error instanceof Error ? `Database unavailable; using mock session. ${error.message}` : 'Database unavailable; using mock session.')
        }
      }
    }

    initialiseDatabase()
    return () => {
      active = false
    }
  }, [])

  const market = marketFixtures.find((item) => item.name === selectedMarket)!
  const marketRemaining = market.demand.value - market.externalSupply.value
  const forecast = useMemo(() => generateSevenDayForecast(market), [market])
  const riskStatus = classifyRisk(market.latestPrice.value, forecast.prices.value)
  const trend = calculateSevenDayTrend(market.historicalPrices, forecast.prices.value)
  const allocations = useMemo(() => allocateGroups(marketFixtures, groups), [groups, marketFixtures])
  const marketCapacities = useMemo(() => calculateCapacityUtilization(marketFixtures, commitments), [commitments, marketFixtures])
  const mismatch = calculateSupplyDemand(
    market.externalSupply.value + market.latestArrival.value,
    demand,
    'Manual',
  )
  const advisory = useMemo(() => buildAdvisory(marketFixtures, groups, allocations, riskStatus, marketCapacities, mismatch.status), [groups, allocations, riskStatus, marketCapacities, mismatch.status, marketFixtures])
  const simulatorScenarios = useMemo(() => calculateSimulator({
    participatingSupply: supply,
    resetSupply: 100,
    demand: 230,
    externalSupplyByMarket: { Bengaluru: 60, Mysuru: 45, Hubballi: 25 },
    provenance: 'Simulated',
  }, marketFixtures, groups), [supply, groups, marketFixtures])

  useEffect(() => {
    if (!planningPeriodId) return
    const timeoutId = window.setTimeout(() => {
      const allocationRows = allocations.flatMap((allocation) =>
        allocation.splits
          .filter((split) => marketIds[split.market])
          .map((split) => ({
            groupId: allocation.groupId,
            marketId: marketIds[split.market]!,
            tonnes: split.quantity,
            netReturnPerKg: allocation.estimatedNetReturnPerKg,
            rationale: allocation.rationale,
          })),
      )
      Promise.all([
        saveAllocationRecommendations(planningPeriodId, allocationRows),
        saveAdvisory(planningPeriodId, advisory),
        saveSimulatorRun(planningPeriodId, supply, simulatorScenarios),
      ]).catch((error) => {
        setNotice(error instanceof Error ? `Database save failed: ${error.message}` : 'Database save failed.')
      })
    }, 600)
    return () => window.clearTimeout(timeoutId)
  }, [planningPeriodId, allocations, advisory, simulatorScenarios, marketIds, supply])

  function resetGlobal() {
    const baseline = createBaselineSession(mockGroups)
    setGroups(baseline.groups)
    setCommitments(baseline.commitments)
    setDemand(baseline.demand)
    setDemandInput(baseline.demandInput)
    setDemandError('')
    setSupply(baseline.supply)
    setRevisionQuantities(baseline.revisionQuantities)
    setSelectedMarket(baseline.selectedMarket)
    setMarketFixtures(mockMarkets.map((market) => ({ ...market })))
    setNotice('Mock demo state reset.')
  }

  async function refreshSellingHistory() {
    if (!planningPeriodId) {
      setHistoryError(databaseStatus === 'fallback'
        ? 'Database is unavailable. No saved selling history can be displayed.'
        : 'Selling history is not available until the planning period loads.')
      setHistoryRows([])
      return
    }
    setHistoryLoading(true)
    setHistoryError('')
    try {
      const commitments = await loadPersistentCommitments(planningPeriodId)
      const rows = commitments.flatMap((commitment: any) => {
        const group = commitment.farmer_groups
        if (!group) return []
        return (commitment.commitment_splits ?? []).map((split: any) => {
          const code = split.markets?.code
          const market: MarketName = code === 'mysuru'
            ? 'Mysuru'
            : code === 'hubballi'
              ? 'Hubballi'
              : 'Bengaluru'
          const marketFixture = marketFixtures.find((item) => item.name === market)
          const tonnes = Number(split.tonnes)
          const netPerKg = (marketFixture?.latestPrice.value ?? 0)
            - Number(group.transport_cost_per_kg ?? 0)
            - Number(group.other_selling_cost_per_kg ?? 0)
          return {
            commitmentId: String(commitment.id),
            groupId: String(commitment.group_id),
            groupName: String(group.name),
            crop: 'Tomato' as const,
            market,
            marketId: String(split.market_id),
            quantity: tonnes,
            sellingDate: String(group.selling_date),
            estimatedNetRevenue: tonnes * 1000 * netPerKg,
            status: commitment.status === 'cancelled' ? 'cancelled' as const : 'confirmed' as const,
          }
        })
      })
      setHistoryRows(rows)
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : 'Could not load saved selling history.')
      setHistoryRows([])
    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => {
    if (active === 'history') {
      refreshSellingHistory()
    }
  }, [active, planningPeriodId])

  async function createSellingPlan() {
    const errors: Record<string, string> = {}
    const quantity = Number(planQuantity)
    const transportCost = Number(planTransportCost)
    if (!planName.trim()) errors.name = 'Farmer group name is required.'
    if (!Number.isFinite(quantity) || quantity <= 0) errors.quantity = 'Harvest quantity must be greater than zero tonnes.'
    if (!planSellingDate) errors.sellingDate = 'Selling date is required.'
    if (planSellingDate && planSellingDate < new Date().toISOString().slice(0, 10)) {
      errors.sellingDate = 'Selling date cannot be in the past.'
    }
    if (planAccessibleMarkets.length === 0) errors.markets = 'Select at least one accessible market.'
    if (!Number.isFinite(transportCost) || transportCost < 0) errors.transport = 'Transportation cost must be zero or greater.'
    if (!planningPeriodId || databaseStatus !== 'persistent') {
      errors.database = 'Supabase is required to save a selling plan.'
    }
    setPlanErrors(errors)
    if (Object.keys(errors).length > 0) return
    const periodId = planningPeriodId as string

    setPlanSaving(true)
    try {
      const preferredMarketId = marketIds[planPreferredMarket]
      const accessibleMarketIds = planAccessibleMarkets
        .map((marketName) => marketIds[marketName])
        .filter((marketId): marketId is string => Boolean(marketId))
      if (!preferredMarketId || accessibleMarketIds.length !== planAccessibleMarkets.length) {
        throw new Error('Market records are unavailable. Refresh and try again.')
      }

      const created = await createPersistentFarmerGroup(periodId, {
        name: planName,
        quantity,
        sellingDate: planSellingDate,
        preferredMarketId,
        accessibleMarketIds,
        transportCostPerKg: transportCost,
      })

      const newGroup: FarmerGroup = {
        id: created.externalKey,
        name: planName.trim(),
        quantity,
        preferredMarket: planPreferredMarket,
        accessibleMarkets: [...planAccessibleMarkets],
        sellingDate: new Date(`${planSellingDate}T00:00:00`).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        transportCostPerKg: transportCost,
        otherSellingCostPerKg: 0,
        status: 'Pending',
      }
      setGroups((current) => [newGroup, ...current])
      setPersistentGroupIds((current) => ({ ...current, [created.externalKey]: created.id }))
      setPlanOpen(false)
      setPlanName('')
      setPlanQuantity('')
      setPlanSellingDate('')
      setPlanTransportCost('2')
      setPlanErrors({})
      setNotice(`Selling plan saved for ${newGroup.name}. Review its recommendation in Collective Allocation.`)
      setActive('allocation')
    } catch (error) {
      setPlanErrors({
        database: error instanceof Error ? error.message : 'Could not save the selling plan.',
      })
    } finally {
      setPlanSaving(false)
    }
  }

  async function confirmGroup(id: string) {
    const allocation = allocations.find((item) => item.groupId === id)
    if (!allocation || allocation.quantity <= 0) return
    const result = confirmCommitment(groups, commitments, marketFixtures, id, allocation)
    if (!result.ok) {
      setNotice(result.reason ?? 'Commitment could not be confirmed.')
      return
    }
    if (planningPeriodId && persistentGroupIds[id]) {
      try {
        await persistCommitment(
          persistentGroupIds[id]!,
          planningPeriodId,
          allocation.splits
            .filter((split) => marketIds[split.market])
            .map((split) => ({
              marketId: marketIds[split.market]!,
              tonnes: split.quantity,
            })),
        )
      } catch (error) {
        setNotice(error instanceof Error ? `Database save failed: ${error.message}` : 'Database save failed.')
        return
      }
    }
    setGroups(result.groups)
    setCommitments(result.commitments)
    setNotice(`Group ${id} confirmed for ${allocation.quantity} T in ${allocation.market}.`)
  }

  async function cancelGroup(id: string) {
    const result = cancelCommitment(groups, commitments, id)
    if (planningPeriodId && persistentGroupIds[id]) {
      try {
        await persistCancelCommitment(persistentGroupIds[id]!, planningPeriodId)
      } catch (error) {
        setNotice(error instanceof Error ? `Database save failed: ${error.message}` : 'Database save failed.')
        return
      }
    }
    setGroups(result.groups)
    setCommitments(result.commitments)
    setNotice(`Commitment cancelled for ${id}; capacity recalculated.`)
  }

  async function reviseGroup(id: string) {
    const group = groups.find((item) => item.id === id)
    const allocation = allocations.find((item) => item.groupId === id)
    if (!group || !allocation) return
    const quantity = revisionQuantities[id] ?? allocation.quantity
    const result = reviseCommitment(groups, commitments, marketFixtures, id, quantity, allocation.market)
    if (!result.ok) {
      setNotice(result.reason ?? 'Revision could not be applied.')
      return
    }
    if (planningPeriodId && persistentGroupIds[id]) {
      try {
        await persistCommitment(
          persistentGroupIds[id]!,
          planningPeriodId,
          [{ market: allocation.market, quantity }].filter((split) => marketIds[split.market]).map((split) => ({
            marketId: marketIds[split.market]!,
            tonnes: split.quantity,
          })),
        )
      } catch (error) {
        setNotice(error instanceof Error ? `Database save failed: ${error.message}` : 'Database save failed.')
        return
      }
    }
    setGroups(result.groups)
    setCommitments(result.commitments)
    setNotice(`Group ${id} commitment revised to ${quantity} T in ${allocation.market}.`)
  }

  const navigate = (id: ScreenId) => {
    setActive(id)
    setDrawerOpen(false)
  }

  return (
    <div className="min-h-screen bg-cream text-light-on-surface font-sans">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {drawerOpen && <button className="fixed inset-0 bg-black/30 z-40 lg:hidden" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-light-surface-low border-r border-light-outline-variant p-4 flex flex-col transition-transform duration-200 ${drawerOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:min-h-[1024px]`}>
        <div className="flex items-center justify-between px-2 pb-6">
          <div className="flex items-center gap-3"><div className="h-10 w-10 rounded-lg bg-forest-green text-white grid place-items-center font-heading font-bold">KM</div><div><p className="font-heading font-bold">KrishiMitra</p><p className="text-xs text-light-outline">FPO Decision Desk</p></div></div>
          <button className="icon-button lg:hidden" onClick={() => setDrawerOpen(false)} aria-label="Close navigation">×</button>
        </div>
        <nav className="space-y-1" aria-label="Primary">
          {navItems.map((item) => <button key={item.id} className={`nav-item ${active === item.id ? 'nav-item-active' : ''}`} onClick={() => navigate(item.id)} aria-current={active === item.id ? 'page' : undefined} aria-label={`Open ${item.label}`}><Icon path={item.icon} /><span>{item.label}</span></button>)}
        </nav>
        <div className="mt-auto">
          <button className="secondary-button w-full" onClick={resetGlobal} aria-label="Reset all demo state to baseline">Reset Demo State</button>
          <p className="mt-3 text-xs text-light-outline leading-relaxed">Mock session. Refresh or close may discard changes.</p>
        </div>
      </aside>

      <main id="main-content" className="lg:ml-64 p-4 lg:p-8">
        <Header title={navItems.find((item) => item.id === active)!.label} subtitle={screenSubtitles[active]} onMenu={() => setDrawerOpen(true)} />
        <div className="max-w-[1152px] mx-auto flex flex-col gap-6">
          <section className="panel onboarding-panel" aria-labelledby="workflow-heading">
            <button className="workflow-toggle" aria-expanded={workflowExpanded} aria-controls="workflow-steps" onClick={() => setWorkflowExpanded((expanded) => !expanded)}>
              <span id="workflow-heading">Selling Plan Workflow</span>
              <span aria-hidden="true">{workflowExpanded ? '−' : '+'}</span>
            </button>
            {workflowExpanded && (
              <ol id="workflow-steps" className="workflow-grid">
                <li><strong>1. Enter Details</strong><span>Create a farmer group selling plan.</span></li>
                <li><strong>2. Generate</strong><span>Review capacity-constrained recommendations.</span></li>
                <li><strong>3. Confirm</strong><span>Securely commit tonnes to markets.</span></li>
                <li><strong>4. View History</strong><span>Revise or cancel saved commitments.</span></li>
              </ol>
            )}
          </section>
          <div className="hidden lg:flex items-end justify-between">
            <div><p className="text-sm text-light-outline">{screenSubtitles[active]}</p><h1 className="font-heading text-3xl font-bold">{navItems.find((item) => item.id === active)!.label}</h1></div>
            <div className="flex gap-2"><ScreenLabel>{riskStatus} mock risk</ScreenLabel><ScreenLabel>{databaseStatus === 'persistent' ? 'Persistent database' : databaseStatus === 'connecting' ? 'Connecting' : 'Mock fallback'}</ScreenLabel><ScreenLabel>{historicalDatabaseCount > 0 ? `${historicalDatabaseCount} stored observations` : 'Stored observations unavailable'}</ScreenLabel><ScreenLabel>{forecastDatabaseCount > 0 ? `${forecastDatabaseCount} stored forecast points` : 'Stored forecasts unavailable'}</ScreenLabel></div>
          </div>
          {notice && <div className="alert-banner" role="status">{notice}</div>}

          {active === 'market' && (
            <>
              <div className="flex justify-end">
                <button className="confirm-button" style={{ minHeight: 40, padding: '8px 16px' }} onClick={() => setPlanOpen((open) => !open)} aria-expanded={planOpen}>
                  {planOpen ? 'Close Selling Plan' : '+ Create Selling Plan'}
                </button>
              </div>
              {planOpen && (
                <section className="panel" aria-labelledby="create-plan-heading">
                  <div className="section-heading">
                    <div><ScreenLabel>Enter Details</ScreenLabel><h2 id="create-plan-heading">Create Selling Plan</h2></div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="form-label">Farmer group name
                      <input className="text-input mt-2" value={planName} onChange={(event) => setPlanName(event.target.value)} placeholder="e.g. Ramanagara Farmers" />
                      {planErrors.name && <span className="block mt-1 text-light-error">{planErrors.name}</span>}
                    </label>
                    <label className="form-label">Crop
                      <input className="text-input mt-2" value="Tomato" readOnly aria-readonly="true" />
                    </label>
                    <label className="form-label">Harvest quantity (tonnes)
                      <input className="text-input mt-2" type="number" min="0.1" step="0.1" value={planQuantity} onChange={(event) => setPlanQuantity(event.target.value)} />
                      {planErrors.quantity && <span className="block mt-1 text-light-error">{planErrors.quantity}</span>}
                    </label>
                    <label className="form-label">Selling date
                      <input className="text-input mt-2" type="date" value={planSellingDate} onChange={(event) => setPlanSellingDate(event.target.value)} />
                      {planErrors.sellingDate && <span className="block mt-1 text-light-error">{planErrors.sellingDate}</span>}
                    </label>
                    <label className="form-label">Preferred market
                      <select className="text-input mt-2" value={planPreferredMarket} onChange={(event) => setPlanPreferredMarket(event.target.value as MarketName)}>
                        {(['Bengaluru', 'Mysuru', 'Hubballi'] as MarketName[]).map((marketName) => <option key={marketName}>{marketName}</option>)}
                      </select>
                    </label>
                    <label className="form-label">Transportation cost (₹/kg)
                      <input className="text-input mt-2" type="number" min="0" step="0.1" value={planTransportCost} onChange={(event) => setPlanTransportCost(event.target.value)} />
                      {planErrors.transport && <span className="block mt-1 text-light-error">{planErrors.transport}</span>}
                    </label>
                  </div>
                  <fieldset className="mt-4">
                    <legend className="form-label">Accessible markets</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(['Bengaluru', 'Mysuru', 'Hubballi'] as MarketName[]).map((marketName) => (
                        <label key={marketName} className="market-tab">
                          <input
                            className="mr-2"
                            type="checkbox"
                            checked={planAccessibleMarkets.includes(marketName)}
                            onChange={(event) => setPlanAccessibleMarkets((current) => event.target.checked
                              ? [...current, marketName]
                              : current.filter((item) => item !== marketName))}
                          />
                          {marketName}
                        </label>
                      ))}
                    </div>
                    {planErrors.markets && <p className="mt-2 text-light-error">{planErrors.markets}</p>}
                  </fieldset>
                  {planErrors.database && <p className="mt-4 alert-banner text-light-error" role="alert">{planErrors.database}</p>}
                  <div className="mt-4 flex gap-2">
                    <button className="confirm-button" style={{ minHeight: 40 }} disabled={planSaving} onClick={createSellingPlan}>
                      {planSaving ? 'Saving…' : 'Save & Generate Recommendations'}
                    </button>
                    <button className="secondary-button" onClick={() => setPlanOpen(false)}>Cancel</button>
                  </div>
                </section>
              )}
              <div className="market-tabs" role="tablist" aria-label="Select mock market">{marketFixtures.map((item) => <button key={item.name} role="tab" aria-selected={selectedMarket === item.name} className={`market-tab ${selectedMarket === item.name ? 'market-tab-active' : ''}`} onClick={() => setSelectedMarket(item.name)}>{item.name}</button>)}</div>
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <article className="metric-card"><p>Latest mock price</p><strong>₹{market.latestPrice.value.toFixed(2)}<small>/kg</small></strong><span>Illustrative · tomato</span></article>
                <article className="metric-card"><p>Mock arrivals</p><strong>{market.latestArrival.value} T</strong><span>Operational fixture</span></article>
                <article className="metric-card"><p>Available remaining demand</p><strong>{marketRemaining} T</strong><span>After mock external supply</span></article>
              </section>
              <section className="panel">
                <div className="section-heading"><div><ScreenLabel>Historical</ScreenLabel><h2>14-day trend comparison</h2></div><span className="text-sm text-light-outline">Mock source label</span></div>
                <PriceChart values={market.historicalPrices} />
                <p className="mt-2 text-sm text-light-outline">Mock historical line; no verified source or live claim.</p>
              </section>
              <section className="panel overflow-x-auto">
                <h2>Mandi comparison</h2>
                <table className="data-table"><thead><tr><th>Market</th><th>Mock price</th><th>Mock arrivals</th><th>Remaining demand</th></tr></thead><tbody>{marketFixtures.map((item) => <tr key={item.name}><td>{item.name}</td><td>₹{item.latestPrice.value.toFixed(2)} /kg</td><td>{item.latestArrival.value} T</td><td>{item.demand.value - item.externalSupply.value} T</td></tr>)}</tbody></table>
              </section>
            </>
          )}

          {active === 'prediction' && (
            <>
              <div className="market-tabs" role="tablist" aria-label="Select forecast market">{marketFixtures.map((item) => <button key={item.name} role="tab" aria-selected={selectedMarket === item.name} className={`market-tab ${selectedMarket === item.name ? 'market-tab-active' : ''}`} onClick={() => setSelectedMarket(item.name)}>{item.name}</button>)}</div>
              <div className="alert-banner"><strong>{forecast.freshness.status} forecast baseline</strong><span className="block">Latest mock observation: {forecast.freshness.latestObservationDate} · {forecast.freshness.ageDays} day(s) old · {forecast.leakageGuard}</span></div>
              <section className="panel overflow-x-auto">
                <div className="section-heading"><div><ScreenLabel>Historical / Forecast / Manual</ScreenLabel><h2>Market-by-market risk and mismatch</h2></div></div>
                <table className="data-table">
                  <thead><tr><th>Market</th><th>Mock supply</th><th>Demand</th><th>Gap</th><th>Alert</th><th>7-day trend</th><th>Provenance</th></tr></thead>
                  <tbody>{marketFixtures.map((item) => {
                    const itemForecast = generateSevenDayForecast(item)
                    const itemTrend = calculateSevenDayTrend(item.historicalPrices, itemForecast.prices.value)
                    const itemDemand = selectedMarket === item.name && demand !== null ? demand : item.demand.value
                    const itemBalance = calculateSupplyDemand(item.externalSupply.value + item.latestArrival.value, itemDemand, selectedMarket === item.name && demand !== null ? 'Manual' : 'Simulated')
                    const demandBadge = selectedMarket === item.name && demand !== null ? 'Manual' : 'Simulated'
                    return <tr key={item.name}><td>{item.name}</td><td>{itemBalance.supply} T</td><td>{itemDemand} T</td><td>{itemBalance.gap > 0 ? `+${itemBalance.gap}` : itemBalance.gap} T</td><td>{itemBalance.status}</td><td>{itemTrend.deltaPercent === null ? 'Unavailable' : `${itemTrend.direction} ${itemTrend.deltaPercent}%`}</td><td><span className="status-confirmed">Historical</span> <span className="status-pending">Forecast</span> <span className="status-pending">{demandBadge}</span></td></tr>
                  })}</tbody>
                </table>
              </section>
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <section className="panel xl:col-span-2"><div className="section-heading"><div><ScreenLabel>Forecast</ScreenLabel><h2>Seven-day mock price range</h2></div><strong className="font-mono">₹{forecast.prices.value[0]?.toFixed(2) ?? '—'}–₹{forecast.prices.value[6]?.toFixed(2) ?? '—'}</strong></div><PriceChart values={forecast.prices.value} forecast /><div className="mt-3 overflow-x-auto"><table className="data-table"><thead><tr><th>Date</th><th>Mock price</th><th>Mock arrival</th></tr></thead><tbody>{forecast.points.map((point) => <tr key={point.date}><td>{point.date}</td><td>₹{point.price.value.toFixed(2)} /kg</td><td>{point.arrival.value} T</td></tr>)}</tbody></table></div></section>
                <section className="panel"><ScreenLabel>Risk</ScreenLabel><h2 className="mt-3">{riskStatus} mock risk</h2><p className="mt-2 text-sm text-light-outline">High ≥20%, Moderate ≥10%, Low below 10%. Illustrative, not calibrated.</p><div className="mt-4 alert-banner"><strong>{trend.direction}</strong><span className="block">{trend.deltaPercent === null ? 'Trend unavailable' : `${trend.deltaPercent}% seven-day average delta`}</span></div></section>
              </div>
              <section className="panel">
                <div className="section-heading"><div><ScreenLabel>Manual estimate</ScreenLabel><h2>Supply-demand mismatch</h2></div></div>
                <label className="form-label">Estimated demand (tonnes)<input className="text-input mt-2" type="number" min="0" step="0.1" aria-label="Estimated demand in tonnes" aria-invalid={demandError ? true : undefined} value={demandInput} onChange={(event) => {
                  const nextInput = event.target.value
                  setDemandInput(nextInput)
                  const result = validateManualOverride(nextInput)
                  if (result.valid) {
                    setDemand(result.value)
                    setDemandError('')
                    if (planningPeriodId && marketIds[selectedMarket]) {
                      saveDemandEstimate(planningPeriodId, marketIds[selectedMarket]!, result.value)
                        .catch((error) => setNotice(error instanceof Error ? `Demand save failed: ${error.message}` : 'Demand save failed.'))
                    }
                  } else {
                    setDemand(null)
                    setDemandError(result.error)
                  }
                }} /></label>
                {demandError && <p className="mt-2 text-sm text-light-error" role="alert">{demandError}</p>}
                <div className={`mismatch mt-4 ${mismatch.status === 'Surplus' ? 'mismatch-surplus' : mismatch.status === 'Shortage' ? 'mismatch-shortage' : ''}`}><span>{mismatch.status}</span><strong>{mismatch.status === 'Balanced' ? '0 T' : `${Math.abs(mismatch.gap)} T`}</strong></div>
                <p className="mt-3 text-sm text-light-outline">Manual override: {classifyOversaturation(market.externalSupply.value + market.latestArrival.value, demand)}. Arrivals are mock supply indicators, not verified demand.</p>
              </section>
            </>
          )}

          {active === 'allocation' && (
            <>
              <div className="alert-banner"><strong>{riskStatus} mock risk</strong><span className="block">{trend.direction} · {trend.deltaPercent === null ? 'Trend unavailable' : `${trend.deltaPercent}% seven-day average delta`}</span></div>
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4">{marketCapacities.map((capacity) => <article className="metric-card" key={capacity.market}><p>{capacity.market} capacity</p><strong>{capacity.remainingCapacity} T</strong><span>{capacity.confirmedQuantity} T confirmed · {capacity.utilizationPercent.toFixed(0)}% utilized</span></article>)}</section>
              <section className="panel overflow-x-auto">
                <div className="section-heading"><div><ScreenLabel>Simulated allocation</ScreenLabel><h2>Farmer group commitments</h2></div><strong className="font-mono text-sm">100 T participating</strong></div>
                <table className="data-table"><thead><tr><th>Group</th><th>Supply</th><th>Preference</th><th>Recommended split</th><th>Headroom</th><th>Status</th><th>Action</th></tr></thead><tbody>{allocations.map((allocation) => {
                  const group = groups.find((item) => item.id === allocation.groupId)!
                  const confirmed = group.status === 'Confirmed'
                  const recommendationText = allocation.splits.map((split) => `${split.quantity} T → ${split.market}`).join(', ')
                  const headroom = allocation.splits.map((split) => {
                    const capacity = marketCapacities.find((item) => item.market === split.market)
                    return `${split.market}: ${capacity?.remainingCapacity ?? 0} T`
                  }).join(', ')
                  return <tr key={group.id}><td>{group.name}</td><td>{group.quantity} T</td><td>{group.preferredMarket}</td><td>{recommendationText}</td><td>{headroom}</td><td><span className={confirmed ? 'status-confirmed' : 'status-pending'}>{confirmed ? 'Confirmed' : 'Pending'}</span></td><td>{confirmed ? <div className="flex gap-2 items-center"><input className="text-input" style={{ width: 72 }} type="number" min="0" max={group.quantity} step="0.1" aria-label={`Revise ${group.name} tonnes`} value={revisionQuantities[group.id] ?? allocation.quantity} onChange={(event) => setRevisionQuantities((current) => ({ ...current, [group.id]: Math.max(0, Number(event.target.value)) }))} /><button className="confirm-button" onClick={() => reviseGroup(group.id)}>Revise</button><button className="cancel-button" onClick={() => cancelGroup(group.id)}>Cancel</button></div> : <button className="confirm-button" disabled={allocation.quantity <= 0} onClick={() => confirmGroup(group.id)}>Confirm</button>}</td></tr>
                })}</tbody></table>
              </section>
            </>
          )}

          {active === 'simulator' && (
            <>
              <div className="alert-banner"><strong>{classifyOversaturation(market.externalSupply.value + market.latestArrival.value, demand)} · {riskStatus} mock risk</strong><span className="block">Dynamic scenario state; no causal price-response model.</span></div>
              <section className="panel"><div className="section-heading"><div><ScreenLabel>Simulated only</ScreenLabel><h2>Participating supply</h2></div><button className="secondary-button" onClick={() => setSupply(100)} aria-label="Reset simulated participating supply to 100 tonnes">Reset Supply</button></div><label className="form-label">Available supply (tonnes)<input className="text-input mt-2" type="range" min="0" max="150" aria-label="Simulated participating supply tonnes" value={supply} onChange={(event) => setSupply(Number(event.target.value))} /><strong className="font-mono block mt-2">{supply} T</strong></label></section>
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {simulatorScenarios.map((scenario) => <article className={`scenario-card ${scenario.name === 'KrishiMitra' ? 'scenario-coordinated' : ''}`} key={scenario.name}><h2>{scenario.name}</h2><strong>₹{Math.round(scenario.netRevenue).toLocaleString('en-IN')}</strong><p>Simulated net revenue</p><div>{scenario.name === 'KrishiMitra' ? `Unallocated: ${scenario.unallocated} T` : `Unsold: ${scenario.unsold} T`}</div></article>)}
              </section>
              <section className="panel overflow-x-auto"><div className="section-heading"><div><ScreenLabel>Simulated</ScreenLabel><h2>Baseline-to-scenario comparison</h2></div></div><table className="data-table"><thead><tr><th>Scenario</th><th>Supply</th><th>Surplus</th><th>Shortage</th><th>Fulfilment</th><th>Oversaturation</th><th>Unsold / unallocated</th><th>Net revenue</th><th>Revenue delta</th></tr></thead><tbody>{simulatorScenarios.map((scenario) => {
                const baselineRevenue = simulatorScenarios[0]?.netRevenue ?? 0
                const delta = scenario.netRevenue - baselineRevenue
                return <tr key={scenario.name}><td>{scenario.name}</td><td>{supply} T</td><td>{scenario.surplus} T</td><td>{scenario.shortage} T</td><td>{scenario.fulfilment === null ? 'Unavailable' : `${scenario.fulfilment.toFixed(1)}%`}</td><td>{scenario.oversaturatedMarkets}</td><td>{scenario.name === 'KrishiMitra' ? `${scenario.unallocated} T unallocated` : `${scenario.unsold} T unsold`}</td><td>₹{Math.round(scenario.netRevenue).toLocaleString('en-IN')}</td><td>{delta >= 0 ? '+' : ''}₹{Math.round(delta).toLocaleString('en-IN')}</td></tr>
              })}</tbody></table></section>
              <div className="alert-banner">Simulation only. No fixed market prices imply actual stabilisation or income gains.</div>
            </>
          )}

          {active === 'advisory' && (
            <>
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4"><article className="metric-card"><p>Coordinated produce</p><strong>{supply} T</strong><span>Simulated participating supply</span></article><article className="metric-card"><p>Mock coordinated revenue</p><strong>₹{Math.round(simulatorScenarios.find((scenario) => scenario.name === 'KrishiMitra')?.netRevenue ?? 0).toLocaleString('en-IN')}</strong><span>Illustrative estimate</span></article><article className="metric-card"><p>Unresolved produce</p><strong>{advisory.reduce((sum, item) => sum + item.unresolvedQuantity, 0)} T</strong><span>Pending recommendation</span></article></section>
              <section className="panel overflow-x-auto"><div className="section-heading"><div><ScreenLabel>Advisory</ScreenLabel><h2>Group recommendation summary</h2></div><span className="text-xs text-light-outline">English template</span></div><table className="data-table"><thead><tr><th>Group</th><th>Commodity</th><th>Quantity</th><th>Market</th><th>Mock price</th><th>Risk</th><th>Status</th><th>Rationale</th></tr></thead><tbody>{advisory.map((item) => <tr key={item.groupId}><td>{item.groupName}</td><td>{item.commodity}</td><td>{item.quantity} T</td><td>{item.market}</td><td>₹{item.expectedPricePerKg.toFixed(2)} /kg</td><td>{item.risk}</td><td><span className={item.status === 'Confirmed' ? 'status-confirmed' : 'status-pending'}>{item.status}</span></td><td>{item.rationale}</td></tr>)}</tbody></table></section>
            </>
          )}

          {active === 'history' && (
            <section className="panel overflow-x-auto">
              <div className="section-heading">
                <div><ScreenLabel>Saved commitments</ScreenLabel><h2>My Selling History</h2></div>
                <button className="secondary-button" onClick={refreshSellingHistory} disabled={historyLoading}>
                  {historyLoading ? 'Loading…' : 'Refresh'}
                </button>
              </div>
              {historyLoading && <div className="alert-banner" role="status">Loading saved selling history…</div>}
              {!historyLoading && historyError && <div className="alert-banner text-light-error" role="alert">Could not load selling history: {historyError}</div>}
              {!historyLoading && !historyError && historyRows.length === 0 && (
                <div className="alert-banner" role="status">
                  No saved commitments yet. Create a selling plan and confirm a recommendation to see history here.
                </div>
              )}
              {!historyLoading && historyRows.length > 0 && (
                <table className="data-table">
                  <thead><tr><th>Farmer group</th><th>Crop</th><th>Market</th><th>Committed quantity</th><th>Selling date</th><th>Estimated net revenue</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {historyRows.map((row) => {
                      const externalKey = Object.entries(persistentGroupIds).find(([, dbId]) => dbId === row.groupId)?.[0]
                      const localGroup = externalKey ? groups.find((item) => item.id === externalKey) : undefined
                      return (
                        <tr key={`${row.commitmentId}-${row.marketId}`}>
                          <td>{row.groupName}</td>
                          <td>{row.crop}</td>
                          <td>{row.market}</td>
                          <td>{row.quantity} T</td>
                          <td>{row.sellingDate}</td>
                          <td>₹{Math.max(0, Math.round(row.estimatedNetRevenue)).toLocaleString('en-IN')}</td>
                          <td><span className={row.status === 'confirmed' ? 'status-confirmed' : 'status-pending'}>{row.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span></td>
                          <td>
                            {row.status === 'confirmed' && externalKey && (
                              <div className="flex gap-2 items-center">
                                <input
                                  className="text-input"
                                  style={{ width: 72 }}
                                  type="number"
                                  min="0.1"
                                  max={localGroup?.quantity ?? row.quantity}
                                  step="0.1"
                                  aria-label={`Revise ${row.groupName} quantity for ${row.market}`}
                                  value={revisionQuantities[externalKey] ?? row.quantity}
                                  onChange={(event) => setRevisionQuantities((current) => ({
                                    ...current,
                                    [externalKey]: Math.max(0, Number(event.target.value)),
                                  }))}
                                />
                                <button className="confirm-button" onClick={async () => {
                                  await reviseGroup(externalKey)
                                  await refreshSellingHistory()
                                }}>Revise</button>
                                <button className="cancel-button" onClick={async () => {
                                  await cancelGroup(externalKey)
                                  await refreshSellingHistory()
                                }}>Cancel</button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
              <p className="mt-3 text-xs text-light-outline">Only confirmed, authorized commitments are shown. Mock prices and net revenue are labeled estimates, not verified income.</p>
            </section>
          )}

          <footer className="py-4 text-xs text-light-outline border-t border-light-outline-variant">{mockFixtureNote}</footer>
        </div>
      </main>
    </div>
  )
}
