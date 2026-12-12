import test from 'node:test'
import assert from 'node:assert/strict'
import { mockGroups, mockMarkets } from '../src/data/mockFixtures.ts'
import {
  allocateGroups,
  calculateSimulator,
  calculateSupplyDemand,
  cancelCommitment,
  confirmCommitment,
  classifyRisk,
  calculateSevenDayTrend,
  classifyOversaturation,
  validateManualOverride,
  calculateCapacityUtilization,
  reviseCommitment,
  validateQuantityConservation,
  createBaselineSession,
  buildAdvisory,
} from '../src/utils/calculations.ts'
import {
  assessForecastFreshness,
  generateAntiLeakageForecast,
  generateSevenDayForecast,
} from '../src/utils/forecastEngine.ts'

test('supply-demand balance distinguishes surplus, shortage, and balance', () => {
  assert.deepEqual(
    calculateSupplyDemand(120, 100, 'Manual'),
    { supply: 120, demand: 100, gap: 20, surplus: 20, shortage: 0, status: 'Surplus', provenance: 'Manual' },
  )
  assert.equal(calculateSupplyDemand(80, 100, 'Manual').status, 'Shortage')
  assert.equal(calculateSupplyDemand(100, 100, 'Manual').status, 'Balanced')
})

test('allocation conserves quantities and produces the 40/35/25 fixture', () => {
  const allocations = allocateGroups(mockMarkets, mockGroups)
  const totals = allocations.reduce((result, item) => {
    item.splits.forEach((split) => {
      result[split.market] = (result[split.market] ?? 0) + split.quantity
    })
    return result
  }, {})
  assert.deepEqual(totals, { Bengaluru: 40, Mysuru: 35, Hubballi: 25 })
  assert.equal(allocations.reduce((sum, item) => sum + item.quantity, 0), 100)
})

test('confirm and cancel commitments update capacity without losing the remainder', () => {
  const initial = allocateGroups(mockMarkets, mockGroups)
  const a = initial.find((item) => item.groupId === 'A')
  const confirmedA = confirmCommitment(mockGroups, [], mockMarkets, 'A', a)
  assert.equal(confirmedA.ok, true)

  const afterA = allocateGroups(mockMarkets, confirmedA.groups)
  const b = afterA.find((item) => item.groupId === 'B')
  const confirmedB = confirmCommitment(confirmedA.groups, confirmedA.commitments, mockMarkets, 'B', b)
  assert.equal(confirmedB.ok, true)

  const afterB = allocateGroups(mockMarkets, confirmedB.groups)
  const c = afterB.find((item) => item.groupId === 'C')
  assert.equal(c.quantity, 10)
  assert.equal(
    c.splits.reduce((sum, split) => sum + split.quantity, 0),
    10,
  )

  const cancelled = cancelCommitment(confirmedB.groups, confirmedB.commitments, 'A')
  assert.equal(cancelled.commitments.length, 1)
  assert.equal(cancelled.groups.find((item) => item.id === 'A').status, 'Pending')
})

test('coordinated simulator leaves 20 tonnes unallocated at 120 tonnes supply', () => {
  const state = {
    participatingSupply: 120,
    resetSupply: 100,
    demand: 230,
    externalSupplyByMarket: { Bengaluru: 60, Mysuru: 45, Hubballi: 25 },
    provenance: 'Simulated',
  }
  const scenarios = calculateSimulator(state, mockMarkets, mockGroups)
  const coordinated = scenarios.find((item) => item.name === 'KrishiMitra')
  assert.equal(coordinated.unallocated, 20)
  assert.equal(
    Object.values(coordinated.marketSplits).reduce((sum, quantity) => sum + quantity, 0),
    100,
  )
})

test('seven-day forecast produces deterministic price and arrival series', () => {
  const first = generateSevenDayForecast(mockMarkets[0])
  const second = generateSevenDayForecast(mockMarkets[0])
  assert.equal(first.prices.value.length, 7)
  assert.equal(first.arrivals.value.length, 7)
  assert.equal(first.points.length, 7)
  assert.ok(first.arrivals.value.every((value) => value >= 0))
  assert.deepEqual(first, second)
  assert.equal(first.prices.provenance, 'Forecast')
  assert.equal(first.arrivals.provenance, 'Forecast')
})

test('risk classification follows 20 percent and 10 percent thresholds', () => {
  assert.equal(classifyRisk(30, [36]), 'High')
  assert.equal(classifyRisk(30, [33]), 'Moderate')
  assert.equal(classifyRisk(30, [31]), 'Low')
  assert.equal(classifyRisk(0, [30]), 'Unavailable')
  assert.equal(classifyRisk(30, []), 'Unavailable')
})

test('seven-day trend and oversaturation alerts update from series', () => {
  const trend = calculateSevenDayTrend([30, 31], [31, 32, 33])
  assert.equal(trend.direction, 'Rise')
  assert.equal(trend.deltaPercent, 3.23)
  assert.equal(classifyOversaturation(120, 100), 'Oversaturated')
  assert.equal(classifyOversaturation(80, 100), 'Shortage alert')
  assert.equal(classifyOversaturation(100, 100), 'Balanced')
  assert.equal(classifyOversaturation(100, null), 'Unavailable')
})

test('manual override rejects blank, negative, infinite, and accepts finite non-negative input', () => {
  assert.equal(validateManualOverride('').valid, false)
  assert.equal(validateManualOverride('-1').valid, false)
  assert.equal(validateManualOverride('Infinity').valid, false)
  assert.equal(validateManualOverride('120.5').valid, true)
  assert.equal(validateManualOverride('120.5').value, 120.5)
})

test('risk thresholds use exact Low, Moderate, and High boundaries', () => {
  assert.equal(classifyRisk(100, [109.99]), 'Low')
  assert.equal(classifyRisk(100, [110]), 'Moderate')
  assert.equal(classifyRisk(100, [119.99]), 'Moderate')
  assert.equal(classifyRisk(100, [120]), 'High')
  assert.equal(classifyRisk(100, [80.01]), 'Moderate')
  assert.equal(classifyRisk(100, [80]), 'High')
  assert.equal(classifyRisk(100, [NaN]), 'Unavailable')
  assert.equal(classifyRisk(Number.NaN, [100]), 'Unavailable')
})

test('zero and equal supply-demand edges remain deterministic', () => {
  assert.equal(calculateSupplyDemand(0, 0, 'Manual').status, 'Balanced')
  assert.equal(calculateSupplyDemand(0, 100, 'Manual').shortage, 100)
  assert.equal(calculateSupplyDemand(100, 0, 'Manual').surplus, 100)
  assert.equal(calculateSupplyDemand(-1, 100, 'Manual').status, 'Unavailable')
  assert.equal(calculateSupplyDemand(100, null, 'Manual').status, 'Unavailable')
})

test('forecast freshness distinguishes fresh, stale, and impossible dates', () => {
  assert.equal(assessForecastFreshness('2026-12-12', '2026-12-12').status, 'Fresh')
  assert.equal(assessForecastFreshness('2026-12-12', '2026-12-19').status, 'Fresh')
  assert.equal(assessForecastFreshness('2026-12-12', '2026-12-20').status, 'Stale')
  assert.equal(assessForecastFreshness('2026-12-20', '2026-12-12').status, 'Unavailable')
})

test('anti-leakage forecast consumes only points at or before cutoff', () => {
  const priorOnly = generateAntiLeakageForecast(
    [20, 21, 22, 999],
    [40, 41, 42, 999],
    3,
  )
  assert.equal(priorOnly.prices.length, 7)
  assert.equal(priorOnly.arrivals.length, 7)
  assert.ok(priorOnly.prices.every((value) => value !== 999))
  assert.ok(priorOnly.arrivals.every((value) => value !== 999))
  assert.throws(
    () => generateAntiLeakageForecast([20, 21], [40, 41], 3),
    /Invalid historical cutoff/,
  )
})

test('Bengaluru capacity transitions exactly 40 to 25 to 5 tonnes', () => {
  const initial = calculateCapacityUtilization(mockMarkets, [])
  assert.equal(initial.find((item) => item.market === 'Bengaluru').remainingCapacity, 40)

  const initialAllocation = allocateGroups(mockMarkets, mockGroups)
  const a = initialAllocation.find((item) => item.groupId === 'A')
  const afterA = confirmCommitment(mockGroups, [], mockMarkets, 'A', a)
  const capacityAfterA = calculateCapacityUtilization(mockMarkets, afterA.commitments)
  assert.equal(capacityAfterA.find((item) => item.market === 'Bengaluru').remainingCapacity, 25)

  const allocationAfterA = allocateGroups(mockMarkets, afterA.groups)
  const b = allocationAfterA.find((item) => item.groupId === 'B')
  const afterB = confirmCommitment(afterA.groups, afterA.commitments, mockMarkets, 'B', b)
  const capacityAfterB = calculateCapacityUtilization(mockMarkets, afterB.commitments)
  assert.equal(capacityAfterB.find((item) => item.market === 'Bengaluru').remainingCapacity, 5)
})

test('commitment revision and cancellation restore capacity and reject over-capacity', () => {
  const initialAllocation = allocateGroups(mockMarkets, mockGroups)
  const a = initialAllocation.find((item) => item.groupId === 'A')
  const confirmed = confirmCommitment(mockGroups, [], mockMarkets, 'A', a)

  const revised = reviseCommitment(confirmed.groups, confirmed.commitments, mockMarkets, 'A', 10, 'Bengaluru')
  assert.equal(revised.ok, true)
  assert.equal(
    calculateCapacityUtilization(mockMarkets, revised.commitments)
      .find((item) => item.market === 'Bengaluru').remainingCapacity,
    30,
  )

  const overCapacity = reviseCommitment(revised.groups, revised.commitments, mockMarkets, 'A', 41, 'Bengaluru')
  assert.equal(overCapacity.ok, false)

  const cancelled = cancelCommitment(revised.groups, revised.commitments, 'A')
  assert.equal(
    calculateCapacityUtilization(mockMarkets, cancelled.commitments)
      .find((item) => item.market === 'Bengaluru').remainingCapacity,
    40,
  )
})

test('multi-market split conservation requires allocated plus unallocated to equal supply', () => {
  const conservation = validateQuantityConservation(
    100,
    { Bengaluru: 40, Mysuru: 35, Hubballi: 25 },
    0,
  )
  assert.equal(conservation.valid, true)
  assert.equal(conservation.allocated, 100)
  assert.equal(conservation.remainder, 0)

  const partial = validateQuantityConservation(
    120,
    { Bengaluru: 40, Mysuru: 35, Hubballi: 25 },
    20,
  )
  assert.equal(partial.valid, true)

  const excessive = validateQuantityConservation(
    100,
    { Bengaluru: 50, Mysuru: 40, Hubballi: 30 },
    0,
  )
  assert.equal(excessive.valid, false)
})

test('commitment, simulator, and advisory remain consistent end-to-end', () => {
  const initialAllocation = allocateGroups(mockMarkets, mockGroups)
  const a = initialAllocation.find((item) => item.groupId === 'A')
  const confirmedA = confirmCommitment(mockGroups, [], mockMarkets, 'A', a)
  const allocationsAfterCommitment = allocateGroups(mockMarkets, confirmedA.groups)
  const capacities = calculateCapacityUtilization(mockMarkets, confirmedA.commitments)
  const advisory = buildAdvisory(mockMarkets, confirmedA.groups, allocationsAfterCommitment, 'Moderate', capacities, 'Balanced')
  const simulator = calculateSimulator({
    participatingSupply: 120,
    resetSupply: 100,
    demand: 230,
    externalSupplyByMarket: { Bengaluru: 60, Mysuru: 45, Hubballi: 25 },
    provenance: 'Simulated',
  }, mockMarkets, confirmedA.groups)

  assert.equal(advisory.find((item) => item.groupId === 'A').status, 'Confirmed')
  assert.equal(capacities.find((item) => item.market === 'Bengaluru').remainingCapacity, 25)
  assert.equal(
    simulator.find((item) => item.name === 'KrishiMitra').unallocated,
    20,
  )
  assert.ok(advisory.every((item) => item.provenance === 'Simulated'))
})

test('global reset restores demand, supply, commitments, revisions, and market', () => {
  const baseline = createBaselineSession(mockGroups)
  assert.deepEqual(baseline.commitments, [])
  assert.equal(baseline.demand, 100)
  assert.equal(baseline.demandInput, '100')
  assert.equal(baseline.supply, 100)
  assert.deepEqual(baseline.revisionQuantities, {})
  assert.equal(baseline.selectedMarket, 'Bengaluru')
  assert.ok(baseline.groups.every((group) => group.status === 'Pending'))
  assert.ok(baseline.groups.every((group) => group.confirmedMarket === undefined))
})

test('simulator default metrics cover conventional, prediction-only, and coordinated parity', () => {
  const state = {
    participatingSupply: 100,
    resetSupply: 100,
    demand: 230,
    externalSupplyByMarket: { Bengaluru: 60, Mysuru: 45, Hubballi: 25 },
    provenance: 'Simulated',
  }
  const scenarios = calculateSimulator(state, mockMarkets, mockGroups)
  const conventional = scenarios.find((item) => item.name === 'Conventional')
  const prediction = scenarios.find((item) => item.name === 'Prediction-only')
  const coordinated = scenarios.find((item) => item.name === 'KrishiMitra')

  assert.deepEqual(conventional.marketSplits, { Bengaluru: 45, Mysuru: 30, Hubballi: 25 })
  assert.deepEqual(prediction.marketSplits, { Bengaluru: 100, Mysuru: 0, Hubballi: 0 })
  assert.deepEqual(coordinated.marketSplits, { Bengaluru: 40, Mysuru: 35, Hubballi: 25 })
  assert.equal(conventional.fulfilment, 95)
  assert.equal(prediction.fulfilment, 40)
  assert.equal(coordinated.fulfilment, 100)
  assert.equal(coordinated.surplus + coordinated.shortage, 0)
})

test('fractional quantity conservation and zero remaining demand remain bounded', () => {
  const fractional = validateQuantityConservation(
    12.5,
    { Bengaluru: 4.25, Mysuru: 3.75, Hubballi: 2.5 },
    2,
  )
  assert.equal(fractional.valid, true)
  assert.equal(fractional.remainder, 0)

  const zeroRemaining = calculateSupplyDemand(60, 60, 'Manual')
  assert.equal(zeroRemaining.status, 'Balanced')
  assert.equal(zeroRemaining.gap, 0)

  const marketState = calculateCapacityUtilization(mockMarkets, [])
  assert.ok(marketState.every((market) =>
    market.remainingCapacity >= 0
    && market.remainingCapacity <= market.initialCapacity
  ))
})
