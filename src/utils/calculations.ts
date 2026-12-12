import type {
  AdvisoryOutput,
  AllocationRecommendation,
  Commitment,
  FarmerGroup,
  Market,
  MarketCapacity,
  MarketName,
  MismatchStatus,
  RiskStatus,
  SimulationScenario,
  SimulatorState,
  SupplyDemandBalance,
} from '../types/domain'

export function calculateSupplyDemand(supply: number, demand: number | null, provenance: 'Simulated' | 'Manual'): SupplyDemandBalance {
  if (demand === null || !Number.isFinite(demand) || !Number.isFinite(supply) || demand < 0 || supply < 0) {
    return { supply, demand: demand ?? 0, gap: 0, surplus: 0, shortage: 0, status: 'Unavailable', provenance }
  }
  const gap = supply - demand
  const status: MismatchStatus = gap > 0 ? 'Surplus' : gap < 0 ? 'Shortage' : 'Balanced'
  return { supply, demand, gap, surplus: Math.max(0, gap), shortage: Math.max(0, -gap), status, provenance }
}

export function validateManualOverride(rawValue: string): { valid: true; value: number } | { valid: false; value: null; error: string } {
  if (rawValue.trim() === '') {
    return { valid: false, value: null, error: 'Enter a demand estimate; missing demand is unavailable.' }
  }
  const value = Number(rawValue)
  if (!Number.isFinite(value) || value < 0) {
    return { valid: false, value: null, error: 'Demand must be a finite, non-negative tonne value.' }
  }
  return { valid: true, value }
}

export function classifyRisk(latestPrice: number, forecastPrices: number[]): RiskStatus {
  if (!Number.isFinite(latestPrice) || latestPrice <= 0 || forecastPrices.length === 0) {
    return 'Unavailable'
  }
  const validForecasts = forecastPrices.filter((value) => Number.isFinite(value) && value >= 0)
  if (validForecasts.length !== forecastPrices.length) return 'Unavailable'
  const maxMovement = validForecasts.reduce(
    (maximum, price) => Math.max(maximum, Math.abs(((price - latestPrice) / latestPrice) * 100)),
    0,
  )
  if (maxMovement >= 20) return 'High'
  if (maxMovement >= 10) return 'Moderate'
  return 'Low'
}

export function calculateSevenDayTrend(historicalPrices: number[], forecastPrices: number[]): {
  deltaPercent: number | null
  direction: 'Rise' | 'Fall' | 'Stable' | 'Unavailable'
} {
  if (historicalPrices.length === 0 || forecastPrices.length === 0) {
    return { deltaPercent: null, direction: 'Unavailable' }
  }
  const latest = historicalPrices.at(-1)!
  if (!Number.isFinite(latest) || latest <= 0) {
    return { deltaPercent: null, direction: 'Unavailable' }
  }
  const averageForecast = forecastPrices.reduce((sum, value) => sum + value, 0) / forecastPrices.length
  if (!Number.isFinite(averageForecast)) {
    return { deltaPercent: null, direction: 'Unavailable' }
  }
  const deltaPercent = ((averageForecast - latest) / latest) * 100
  const direction = Math.abs(deltaPercent) < 1 ? 'Stable' : deltaPercent > 0 ? 'Rise' : 'Fall'
  return { deltaPercent: Number(deltaPercent.toFixed(2)), direction }
}

export function classifyOversaturation(supply: number, demand: number | null): 'Oversaturated' | 'Shortage alert' | 'Balanced' | 'Unavailable' {
  const balance = calculateSupplyDemand(supply, demand, 'Manual')
  if (balance.status === 'Unavailable') return 'Unavailable'
  if (balance.status === 'Surplus') return 'Oversaturated'
  if (balance.status === 'Shortage') return 'Shortage alert'
  return 'Balanced'
}

export function calculateCapacityUtilization(
  markets: Market[],
  commitments: Commitment[],
): MarketCapacity[] {
  return markets.map((market) => {
    const initialCapacity = market.demand.value - market.externalSupply.value
    const confirmedQuantity = commitments
        .reduce((sum, commitment) => sum + (
          commitment.splits
            .filter((split) => split.market === market.name)
            .reduce((splitSum, split) => splitSum + split.quantity, 0)
        ), 0)
    const remainingCapacity = Math.max(0, initialCapacity - confirmedQuantity)
    const utilizationPercent = initialCapacity > 0
      ? (confirmedQuantity / initialCapacity) * 100
      : 0
    return {
      market: market.name,
      initialCapacity,
      remainingCapacity,
      confirmedQuantity,
      utilizationPercent: Math.min(100, utilizationPercent),
    }
  })
}

export function allocateGroups(markets: Market[], groups: FarmerGroup[]): AllocationRecommendation[] {
  const remaining = Object.fromEntries(
    markets.map((market) => [market.name, market.demand.value - market.externalSupply.value]),
  ) as Record<MarketName, number>
  const confirmed = groups.filter((group) => group.status === 'Confirmed')
  confirmed.forEach((group) => {
    const splits = group.confirmedSplits?.length
      ? group.confirmedSplits
      : group.confirmedMarket
        ? [{ market: group.confirmedMarket, quantity: group.confirmedQuantity ?? 0 }]
        : []
    splits.forEach((split) => {
      remaining[split.market] = Math.max(0, remaining[split.market] - split.quantity)
    })
  })

  return groups.map((group) => {
    if (group.status === 'Confirmed' && group.confirmedMarket) {
      const quantity = group.confirmedQuantity ?? 0
      const market = markets.find((item) => item.name === group.confirmedMarket)!
      return {
        groupId: group.id,
        market: group.confirmedMarket,
        quantity,
        estimatedNetReturnPerKg: market.latestPrice.value - group.transportCostPerKg - group.otherSellingCostPerKg,
        rationale: 'Confirmed commitment retained; capacity deducted.',
        provenance: 'Simulated',
        splits: group.confirmedSplits?.length
          ? group.confirmedSplits
          : [{ market: group.confirmedMarket, quantity: group.confirmedQuantity ?? 0 }],
      }
    }

    const choices = markets
      .filter((market) => group.accessibleMarkets.includes(market.name))
      .map((market) => ({
        market,
        netReturn: market.latestPrice.value - group.transportCostPerKg - group.otherSellingCostPerKg,
      }))
      .sort((a, b) => {
        if (a.market.name === group.preferredMarket && b.market.name !== group.preferredMarket) return -1
        if (b.market.name === group.preferredMarket && a.market.name !== group.preferredMarket) return 1
        return b.netReturn - a.netReturn
      })

    if (choices.every((item) => remaining[item.market.name] <= 0)) {
      return {
        groupId: group.id,
        market: choices[0]?.market.name ?? group.preferredMarket,
        quantity: 0,
        estimatedNetReturnPerKg: choices[0]?.netReturn ?? 0,
        rationale: 'No remaining accessible market capacity.',
        provenance: 'Simulated',
        splits: [],
      }
    }

    let remainingQuantity = group.quantity
    const splits: { market: MarketName; quantity: number }[] = []
    for (const choice of choices) {
      if (remainingQuantity <= 0) break
      const quantity = Math.min(remainingQuantity, remaining[choice.market.name])
      if (quantity <= 0) continue
      remaining[choice.market.name] -= quantity
      remainingQuantity -= quantity
      splits.push({ market: choice.market.name, quantity })
    }
    const primary = splits[0]
    const primaryMarket = markets.find((item) => item.name === primary.market)!
    const primaryReturn = primaryMarket.latestPrice.value - group.transportCostPerKg - group.otherSellingCostPerKg
    const quantity = splits.reduce((sum, split) => sum + split.quantity, 0)
    return {
      groupId: group.id,
      market: primary.market,
      quantity,
      estimatedNetReturnPerKg: primaryReturn,
      rationale: `Highest net return among accessible markets with remaining capacity.`,
      provenance: 'Simulated',
      splits,
    }
  })
}

export function confirmCommitment(
  groups: FarmerGroup[],
  commitments: Commitment[],
  markets: Market[],
  groupId: string,
  recommendation: AllocationRecommendation,
): { groups: FarmerGroup[]; commitments: Commitment[]; ok: boolean; reason?: string } {
  const group = groups.find((item) => item.id === groupId)
  if (!group) return { groups, commitments, ok: false, reason: 'Unknown anonymous group.' }
  if (!group.accessibleMarkets.includes(recommendation.market)) {
    return { groups, commitments, ok: false, reason: 'Market is not accessible for this group.' }
  }

  const capacities = calculateCapacityUtilization(markets, commitments)
  const existing = commitments.find((item) => item.groupId === groupId)
  if (recommendation.quantity < 0 || recommendation.quantity > group.quantity) {
    return { groups, commitments, ok: false, reason: 'Commitment exceeds group availability.' }
  }
  const splits = recommendation.splits.length > 0
    ? recommendation.splits
    : [{ market: recommendation.market, quantity: recommendation.quantity }]
  for (const split of splits) {
    if (!group.accessibleMarkets.includes(split.market)) {
      return { groups, commitments, ok: false, reason: 'Market is not accessible for this group.' }
    }
    const capacity = capacities.find((item) => item.market === split.market)
    const existingSplitQuantity = existing?.splits
      .filter((item) => item.market === split.market)
      .reduce((sum, item) => sum + item.quantity, 0) ?? 0
    if (split.quantity > (capacity?.remainingCapacity ?? 0) + existingSplitQuantity) {
      return { groups, commitments, ok: false, reason: 'Commitment exceeds remaining market capacity.' }
    }
  }

  const nextGroups = groups.map((item) => item.id === groupId
    ? { ...item, status: 'Confirmed' as const, confirmedMarket: recommendation.market, confirmedQuantity: recommendation.quantity, confirmedSplits: splits }
    : item)
  const nextCommitments = [
    ...commitments.filter((item) => item.groupId !== groupId),
    {
      groupId,
      market: recommendation.market,
      quantity: recommendation.quantity,
      status: 'Confirmed' as const,
      provenance: 'Simulated' as const,
      splits,
    },
  ]
  return { groups: nextGroups, commitments: nextCommitments, ok: true }
}

export function cancelCommitment(
  groups: FarmerGroup[],
  commitments: Commitment[],
  groupId: string,
): { groups: FarmerGroup[]; commitments: Commitment[] } {
  return {
    groups: groups.map((group) => group.id === groupId
      ? { ...group, status: 'Pending' as const, confirmedMarket: undefined, confirmedQuantity: undefined, confirmedSplits: undefined }
      : group),
    commitments: commitments.filter((commitment) => commitment.groupId !== groupId),
  }
}

export function reviseCommitment(
  groups: FarmerGroup[],
  commitments: Commitment[],
  markets: Market[],
  groupId: string,
  quantity: number,
  market: MarketName,
): { groups: FarmerGroup[]; commitments: Commitment[]; ok: boolean; reason?: string } {
  const group = groups.find((item) => item.id === groupId)
  if (!group) return { groups, commitments, ok: false, reason: 'Unknown anonymous group.' }
  if (!Number.isFinite(quantity) || quantity < 0) {
    return { groups, commitments, ok: false, reason: 'Revision quantity must be non-negative.' }
  }
  if (quantity > group.quantity) {
    return { groups, commitments, ok: false, reason: 'Revision exceeds group supply.' }
  }
  if (!group.accessibleMarkets.includes(market)) {
    return { groups, commitments, ok: false, reason: 'Market is not accessible for this group.' }
  }
  return confirmCommitment(groups, commitments, markets, groupId, {
    groupId,
    market,
    quantity,
    estimatedNetReturnPerKg: 0,
    rationale: 'Revised commitment.',
    provenance: 'Simulated',
    splits: [{ market, quantity }],
  })
}

export function validateQuantityConservation(
  totalSupply: number,
  allocatedByMarket: Record<MarketName, number>,
  unallocated: number,
): { valid: boolean; allocated: number; remainder: number } {
  const allocated = Object.values(allocatedByMarket).reduce((sum, quantity) => sum + quantity, 0)
  const remainder = totalSupply - allocated - unallocated
  return {
    valid: Number.isFinite(remainder)
      && remainder === 0
      && allocated >= 0
      && unallocated >= 0
      && allocated <= totalSupply,
    allocated,
    remainder,
  }
}

export function createBaselineSession(
  baselineGroups: FarmerGroup[],
): {
  groups: FarmerGroup[]
  commitments: Commitment[]
  demand: number
  demandInput: string
  supply: number
  revisionQuantities: Record<string, number>
  selectedMarket: MarketName
} {
  return {
    groups: baselineGroups.map((group) => ({
      ...group,
      status: 'Pending',
      confirmedMarket: undefined,
      confirmedQuantity: undefined,
      confirmedSplits: undefined,
    })),
    commitments: [],
    demand: 100,
    demandInput: '100',
    supply: 100,
    revisionQuantities: {},
    selectedMarket: 'Bengaluru',
  }
}

function marketSplitsForParticipatingSupply(
  participatingSupply: number,
  groups: FarmerGroup[],
  markets: Market[],
  strategy: 'conventional' | 'prediction' | 'coordinated',
): Record<MarketName, number> {
  const empty: Record<MarketName, number> = { Bengaluru: 0, Mysuru: 0, Hubballi: 0 }
  if (!Number.isFinite(participatingSupply) || participatingSupply <= 0) return empty

  if (strategy === 'prediction') {
    const preferred = [...markets].sort((a, b) => b.latestPrice.value - a.latestPrice.value)[0]
    return { ...empty, [preferred.name]: participatingSupply }
  }

  if (strategy === 'conventional') {
    const scale = Math.min(1, participatingSupply / 100)
    const baseline: Record<MarketName, number> = { Bengaluru: 45, Mysuru: 30, Hubballi: 25 }
    if (participatingSupply <= 100) {
      return {
        Bengaluru: baseline.Bengaluru * scale,
        Mysuru: baseline.Mysuru * scale,
        Hubballi: baseline.Hubballi * scale,
      }
    }
    const total = participatingSupply
    let remaining = total
    const result = { ...empty }
    groups.forEach((group) => {
      if (remaining <= 0) return
      const quantity = Math.min(group.quantity, remaining)
      result[group.preferredMarket] += quantity
      remaining -= quantity
    })
    return result
  }

  const remaining = Object.fromEntries(
    markets.map((market) => [market.name, market.demand.value - market.externalSupply.value]),
  ) as Record<MarketName, number>
  const result = { ...empty }
  let remainingSupply = participatingSupply

  markets
    .slice()
    .sort((a, b) => b.latestPrice.value - a.latestPrice.value)
    .forEach((market) => {
      const quantity = Math.min(remainingSupply, remaining[market.name])
      result[market.name] += quantity
      remaining[market.name] -= quantity
      remainingSupply -= quantity
    })
  return result
}

export function calculateSimulator(
  state: SimulatorState,
  markets: Market[],
  groups: FarmerGroup[],
): SimulationScenario[] {
  const names = ['Conventional', 'Prediction-only', 'KrishiMitra'] as const
  return names.map((name) => {
    const strategy = name === 'Conventional' ? 'conventional' : name === 'Prediction-only' ? 'prediction' : 'coordinated'
    const splits = marketSplitsForParticipatingSupply(state.participatingSupply, groups, markets, strategy)
    let surplus = 0
    let shortage = 0
    let oversaturatedMarkets = 0
    let saleable = 0
    let grossRevenue = 0
    let sentCost = 0

    markets.forEach((market) => {
      const totalSupply = market.externalSupply.value + splits[market.name]
      const gap = totalSupply - market.demand.value
      surplus += Math.max(0, gap)
      shortage += Math.max(0, -gap)
      if (gap > 0) oversaturatedMarkets += 1

      const remainingDemand = Math.max(0, market.demand.value - market.externalSupply.value)
      const sold = Math.min(splits[market.name], remainingDemand)
      saleable += sold
      grossRevenue += sold * 1000 * market.latestPrice.value
      sentCost += splits[market.name] * 1000 * market.transportCost.value
    })

    const initialRemainingDemand = markets.reduce(
      (sum, market) => sum + Math.max(0, market.demand.value - market.externalSupply.value),
      0,
    )
    const allocated = Object.values(splits).reduce((sum, quantity) => sum + quantity, 0)
    const unallocated = strategy === 'coordinated'
      ? Math.max(0, state.participatingSupply - allocated)
      : 0
    const fulfilment = initialRemainingDemand > 0
      ? (saleable / initialRemainingDemand) * 100
      : null
    const unsold = Math.max(0, allocated - saleable)

    return {
      name,
      marketSplits: splits,
      surplus,
      shortage,
      fulfilment,
      oversaturatedMarkets,
      unsold,
      unallocated,
      netRevenue: grossRevenue - sentCost,
      provenance: 'Simulated',
    }
  })
}

export function buildAdvisory(
  markets: Market[],
  groups: FarmerGroup[],
  allocations: AllocationRecommendation[],
  risk: RiskStatus = 'Moderate',
  capacities: MarketCapacity[] = calculateCapacityUtilization(markets, []),
  mismatchStatus: MismatchStatus = 'Balanced',
): AdvisoryOutput[] {
  return groups.map((group) => {
    const recommendation = allocations.find((item) => item.groupId === group.id)!
    const market = markets.find((item) => item.name === recommendation.market)!
    const unresolvedQuantity = Math.max(0, group.quantity - recommendation.quantity)
    const capacity = capacities.find((item) => item.market === recommendation.market)
    const statusRationale = `${recommendation.rationale} ${capacity?.remainingCapacity ?? 0} T remaining capacity; mismatch is ${mismatchStatus.toLowerCase()}.`
    return {
      groupId: group.id,
      groupName: group.name,
      commodity: 'Tomato',
      market: recommendation.market,
      quantity: recommendation.quantity,
      sellingDate: group.sellingDate,
      expectedPricePerKg: market.latestPrice.value,
      transportCostPerKg: group.transportCostPerKg,
      otherSellingCostPerKg: group.otherSellingCostPerKg,
      estimatedNetReturn: recommendation.quantity * 1000 * recommendation.estimatedNetReturnPerKg,
      risk,
      status: group.status,
      rationale: statusRationale,
      unresolvedQuantity,
      limitations: [
        'Mock prices and arrivals; not verified market data.',
        'Greedy allocation is not globally optimal.',
        'No causal price or income impact is modeled.',
      ],
      provenance: 'Simulated',
    }
  })
}
