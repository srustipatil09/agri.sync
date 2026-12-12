export type DataProvenance = 'Historical' | 'Forecast' | 'Manual' | 'Simulated'
export type MarketName = 'Bengaluru' | 'Mysuru' | 'Hubballi'
export type CommitmentStatus = 'Pending' | 'Confirmed'
export type MismatchStatus = 'Balanced' | 'Surplus' | 'Shortage' | 'Unavailable'
export type RiskStatus = 'Low' | 'Moderate' | 'High' | 'Unavailable'

export interface ProvenancedValue<T> {
  provenance: DataProvenance
  value: T
  limitation?: string
}

export interface Market {
  name: MarketName
  latestPrice: ProvenancedValue<number>
  latestArrival: ProvenancedValue<number>
  demand: ProvenancedValue<number>
  externalSupply: ProvenancedValue<number>
  transportCost: ProvenancedValue<number>
  historicalPrices: number[]
  historicalArrivals: number[]
  latestObservationDate: string
  forecastPrices: ProvenancedValue<number[]>
  forecastArrivals: ProvenancedValue<number[]>
}

export interface ForecastPoint {
  date: string
  price: ProvenancedValue<number>
  arrival: ProvenancedValue<number>
}

export interface DemandEstimate {
  market: MarketName
  tonnes: number
  provenance: 'Manual' | 'Simulated'
  period: string
}

export interface FarmerGroup {
  id: string
  name: string
  quantity: number
  preferredMarket: MarketName
  accessibleMarkets: MarketName[]
  sellingDate: string
  transportCostPerKg: number
  otherSellingCostPerKg: number
  status: CommitmentStatus
  confirmedMarket?: MarketName
  confirmedQuantity?: number
  confirmedSplits?: AllocationSegment[]
}

export interface AllocationSegment {
  market: MarketName
  quantity: number
}

export interface AllocationRecommendation {
  groupId: string
  market: MarketName
  quantity: number
  estimatedNetReturnPerKg: number
  rationale: string
  provenance: 'Simulated'
  splits: AllocationSegment[]
}

export interface Commitment {
  groupId: string
  market: MarketName
  quantity: number
  status: 'Confirmed'
  provenance: 'Simulated'
  splits: AllocationSegment[]
}

export interface SupplyDemandBalance {
  supply: number
  demand: number
  gap: number
  surplus: number
  shortage: number
  status: MismatchStatus
  provenance: 'Simulated' | 'Manual'
}

export interface MarketCapacity {
  market: MarketName
  initialCapacity: number
  remainingCapacity: number
  confirmedQuantity: number
  utilizationPercent: number
}

export interface SimulatorState {
  participatingSupply: number
  resetSupply: number
  demand: number
  externalSupplyByMarket: Record<MarketName, number>
  provenance: 'Simulated'
}

export interface SimulationScenario {
  name: 'Conventional' | 'Prediction-only' | 'KrishiMitra'
  marketSplits: Record<MarketName, number>
  surplus: number
  shortage: number
  fulfilment: number | null
  oversaturatedMarkets: number
  unsold: number
  unallocated: number
  netRevenue: number
  provenance: 'Simulated'
}

export interface AdvisoryOutput {
  groupId: string
  groupName: string
  commodity: 'Tomato'
  market: MarketName
  quantity: number
  sellingDate: string
  expectedPricePerKg: number
  transportCostPerKg: number
  otherSellingCostPerKg: number
  estimatedNetReturn: number
  risk: RiskStatus
  status: CommitmentStatus
  rationale: string
  unresolvedQuantity: number
  limitations: string[]
  provenance: 'Simulated'
}

export interface FpoSessionState {
  groups: FarmerGroup[]
  demands: DemandEstimate[]
  commitments: Commitment[]
  allocationRecommendations: AllocationRecommendation[]
  advisory: AdvisoryOutput[]
  simulator: SimulatorState
}
