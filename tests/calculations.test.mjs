import test from 'node:test'
import assert from 'node:assert/strict'
import { mockGroups, mockMarkets } from '../src/data/mockFixtures.ts'
import {
  allocateGroups,
  calculateSimulator,
  calculateSupplyDemand,
  cancelCommitment,
  confirmCommitment,
} from '../src/utils/calculations.ts'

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
