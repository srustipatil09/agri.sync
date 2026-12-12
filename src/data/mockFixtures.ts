export type MarketName = 'Bengaluru' | 'Mysuru' | 'Hubballi'

export interface MarketFixture {
  name: MarketName
  price: number
  arrival: number
  demand: number
  externalSupply: number
  transportCost: number
  history: number[]
  forecast: number[]
}

export interface FarmerGroup {
  id: string
  name: string
  quantity: number
  preferredMarket: MarketName
  status: 'Pending' | 'Confirmed'
  confirmedMarket?: MarketName
  confirmedQuantity?: number
}

export const mockMarkets: MarketFixture[] = [
  { name: 'Bengaluru', price: 30, arrival: 60, demand: 100, externalSupply: 60, transportCost: 2, history: [27.2, 27.8, 28.1, 27.6, 29.2, 28.8, 29.4, 30], forecast: [30.4, 30.1, 29.8, 29.5, 29.2, 28.9, 28.6] },
  { name: 'Mysuru', price: 26, arrival: 45, demand: 80, externalSupply: 45, transportCost: 1.5, history: [24.8, 25.1, 25.6, 25.2, 25.9, 26.2, 25.8, 26], forecast: [26.2, 26.0, 25.8, 25.7, 25.5, 25.3, 25.1] },
  { name: 'Hubballi', price: 24, arrival: 25, demand: 50, externalSupply: 25, transportCost: 1, history: [23.4, 23.7, 23.5, 24.1, 23.9, 24.3, 24.1, 24], forecast: [24.1, 24.0, 23.9, 23.8, 23.7, 23.6, 23.5] },
]

export const mockGroups: FarmerGroup[] = [
  { id: 'A', name: 'Group A', quantity: 15, preferredMarket: 'Bengaluru', status: 'Pending' },
  { id: 'B', name: 'Group B', quantity: 20, preferredMarket: 'Bengaluru', status: 'Pending' },
  { id: 'C', name: 'Group C', quantity: 10, preferredMarket: 'Bengaluru', status: 'Pending' },
  { id: 'D', name: 'Group D', quantity: 30, preferredMarket: 'Mysuru', status: 'Pending' },
  { id: 'E', name: 'Group E', quantity: 25, preferredMarket: 'Hubballi', status: 'Pending' },
]

export const mockFixtureNote = 'Mock operational fixture — realistic example data, not a measured market observation.'
