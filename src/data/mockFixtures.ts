import type { FarmerGroup, Market, MarketName } from '../types/domain'

export type { FarmerGroup, MarketName } from '../types/domain'

export const mockMarkets: Market[] = [
  { name: 'Bengaluru', latestPrice: { provenance: 'Simulated', value: 30, limitation: 'Illustrative fixture price' }, latestArrival: { provenance: 'Simulated', value: 60, limitation: 'Illustrative fixture arrival' }, demand: { provenance: 'Simulated', value: 100 }, externalSupply: { provenance: 'Simulated', value: 60 }, transportCost: { provenance: 'Simulated', value: 2 }, historicalPrices: [27.2, 27.8, 28.1, 27.6, 29.2, 28.8, 29.4, 30], historicalArrivals: [56, 58, 61, 57, 64, 62, 60, 60], forecastPrices: { provenance: 'Forecast', value: [30.4, 30.1, 29.8, 29.5, 29.2, 28.9, 28.6], limitation: 'Mock forecast series' }, forecastArrivals: { provenance: 'Forecast', value: [62, 58, 55, 53, 52, 51, 50], limitation: 'Mock arrival series' } },
  { name: 'Mysuru', latestPrice: { provenance: 'Simulated', value: 26, limitation: 'Illustrative fixture price' }, latestArrival: { provenance: 'Simulated', value: 45, limitation: 'Illustrative fixture arrival' }, demand: { provenance: 'Simulated', value: 80 }, externalSupply: { provenance: 'Simulated', value: 45 }, transportCost: { provenance: 'Simulated', value: 1.5 }, historicalPrices: [24.8, 25.1, 25.6, 25.2, 25.9, 26.2, 25.8, 26], historicalArrivals: [42, 43, 44, 43, 46, 47, 46, 45], forecastPrices: { provenance: 'Forecast', value: [26.2, 26.0, 25.8, 25.7, 25.5, 25.3, 25.1], limitation: 'Mock forecast series' }, forecastArrivals: { provenance: 'Forecast', value: [46, 44, 43, 42, 41, 40, 39], limitation: 'Mock arrival series' } },
  { name: 'Hubballi', latestPrice: { provenance: 'Simulated', value: 24, limitation: 'Illustrative fixture price' }, latestArrival: { provenance: 'Simulated', value: 25, limitation: 'Illustrative fixture arrival' }, demand: { provenance: 'Simulated', value: 50 }, externalSupply: { provenance: 'Simulated', value: 25 }, transportCost: { provenance: 'Simulated', value: 1 }, historicalPrices: [23.4, 23.7, 23.5, 24.1, 23.9, 24.3, 24.1, 24], historicalArrivals: [23, 24, 25, 24, 26, 27, 26, 25], forecastPrices: { provenance: 'Forecast', value: [24.1, 24.0, 23.9, 23.8, 23.7, 23.6, 23.5], limitation: 'Mock forecast series' }, forecastArrivals: { provenance: 'Forecast', value: [27, 26, 25, 24, 24, 23, 23], limitation: 'Mock arrival series' } },
]

export const mockGroups: FarmerGroup[] = [
  { id: 'A', name: 'Group A', quantity: 15, preferredMarket: 'Bengaluru', accessibleMarkets: ['Bengaluru', 'Mysuru', 'Hubballi'], sellingDate: '15 Dec 2026', transportCostPerKg: 2, otherSellingCostPerKg: 0, status: 'Pending' },
  { id: 'B', name: 'Group B', quantity: 20, preferredMarket: 'Bengaluru', accessibleMarkets: ['Bengaluru', 'Mysuru', 'Hubballi'], sellingDate: '15 Dec 2026', transportCostPerKg: 2, otherSellingCostPerKg: 0, status: 'Pending' },
  { id: 'C', name: 'Group C', quantity: 10, preferredMarket: 'Bengaluru', accessibleMarkets: ['Bengaluru', 'Mysuru', 'Hubballi'], sellingDate: '15 Dec 2026', transportCostPerKg: 2, otherSellingCostPerKg: 0, status: 'Pending' },
  { id: 'D', name: 'Group D', quantity: 30, preferredMarket: 'Mysuru', accessibleMarkets: ['Bengaluru', 'Mysuru', 'Hubballi'], sellingDate: '15 Dec 2026', transportCostPerKg: 1.5, otherSellingCostPerKg: 0, status: 'Pending' },
  { id: 'E', name: 'Group E', quantity: 25, preferredMarket: 'Hubballi', accessibleMarkets: ['Bengaluru', 'Mysuru', 'Hubballi'], sellingDate: '15 Dec 2026', transportCostPerKg: 1, otherSellingCostPerKg: 0, status: 'Pending' },
]

export const mockFixtureNote = 'Mock operational fixture — realistic example data, not a measured market observation.'
