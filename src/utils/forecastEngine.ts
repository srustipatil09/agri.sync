import type { ForecastPoint, Market, ProvenancedValue } from '../types/domain'

export interface SevenDayForecast {
  prices: ProvenancedValue<number[]>
  arrivals: ProvenancedValue<number[]>
  points: ForecastPoint[]
  cumulativeArrival: number
  priceTrendDeltaPercent: number
  method: 'Deterministic trailing average'
  freshness: ForecastFreshness
  leakageGuard: 'Prior-baseline-only'
}

export interface ForecastFreshness {
  latestObservationDate: string
  forecastAsOfDate: string
  ageDays: number
  stale: boolean
  status: 'Fresh' | 'Stale' | 'Unavailable'
}

export function assessForecastFreshness(
  latestObservationDate: string,
  forecastAsOfDate: string,
  staleAfterDays = 7,
): ForecastFreshness {
  const latest = new Date(`${latestObservationDate}T00:00:00Z`)
  const asOf = new Date(`${forecastAsOfDate}T00:00:00Z`)
  if (!Number.isFinite(latest.getTime()) || !Number.isFinite(asOf.getTime()) || latest > asOf) {
    return {
      latestObservationDate,
      forecastAsOfDate,
      ageDays: 0,
      stale: true,
      status: 'Unavailable',
    }
  }
  const ageDays = Math.max(0, Math.floor((asOf.getTime() - latest.getTime()) / 86400000))
  const stale = ageDays > staleAfterDays
  return {
    latestObservationDate,
    forecastAsOfDate,
    ageDays,
    stale,
    status: stale ? 'Stale' : 'Fresh',
  }
}

export function generateAntiLeakageForecast(
  baselinePrices: number[],
  baselineArrivals: number[],
  cutoffIndex: number,
): { prices: number[]; arrivals: number[] } {
  if (
    !Number.isInteger(cutoffIndex)
    || cutoffIndex < 0
    || cutoffIndex > baselinePrices.length
    || cutoffIndex > baselineArrivals.length
  ) {
    throw new Error('Invalid historical cutoff; target values may not be consumed.')
  }
  const priorPrices = baselinePrices.slice(0, cutoffIndex).filter((value) => Number.isFinite(value) && value > 0)
  const priorArrivals = baselineArrivals.slice(0, cutoffIndex).filter((value) => Number.isFinite(value) && value >= 0)
  if (priorPrices.length === 0 || priorArrivals.length === 0) {
    return { prices: [], arrivals: [] }
  }
  const prices = priorPrices.slice(-7)
  const arrivals = priorArrivals.slice(-7)
  const priceAverage = prices.reduce((sum, value) => sum + value, 0) / prices.length
  const arrivalAverage = arrivals.reduce((sum, value) => sum + value, 0) / arrivals.length
  const priceSlope = prices.length >= 2 ? prices.at(-1)! - prices.at(-2)! : 0
  const arrivalSlope = arrivals.length >= 2 ? arrivals.at(-1)! - arrivals.at(-2)! : 0
  return {
    prices: Array.from({ length: 7 }, (_, index) => Number(Math.max(0, priceAverage + priceSlope * (index + 1)).toFixed(2))),
    arrivals: Array.from({ length: 7 }, (_, index) => Number(Math.max(0, arrivalAverage + (arrivalSlope * (index + 1)) / 7).toFixed(2))),
  }
}

export function generateSevenDayForecast(
  market: Market,
  startDate = '2026-12-13',
): SevenDayForecast {
  const freshness = assessForecastFreshness(market.latestObservationDate, startDate)
  const validPrices = market.historicalPrices.filter((value) => Number.isFinite(value) && value > 0)
  const validArrivals = market.historicalArrivals.filter((value) => Number.isFinite(value) && value >= 0)

  if (validPrices.length === 0 || validArrivals.length === 0) {
    return {
      prices: { provenance: 'Forecast', value: [], limitation: 'Unavailable: insufficient mock historical series.' },
      arrivals: { provenance: 'Forecast', value: [], limitation: 'Unavailable: insufficient mock historical series.' },
      points: [],
      cumulativeArrival: 0,
      priceTrendDeltaPercent: 0,
      method: 'Deterministic trailing average',
      freshness,
      leakageGuard: 'Prior-baseline-only',
    }
  }

  const priceWindow = validPrices.slice(-7)
  const arrivalWindow = validArrivals.slice(-7)
  const priceAverage = priceWindow.reduce((sum, value) => sum + value, 0) / priceWindow.length
  const arrivalAverage = arrivalWindow.reduce((sum, value) => sum + value, 0) / arrivalWindow.length
  const priceSlope = validPrices.length >= 2
    ? (validPrices.at(-1)! - validPrices.at(-2)!)
    : 0

  const prices = Array.from({ length: 7 }, (_, index) => {
    const projected = priceAverage + priceSlope * (index + 1)
    return Math.max(0, Number(projected.toFixed(2)))
  })
  const arrivals = Array.from({ length: 7 }, (_, index) => {
    const projected = arrivalAverage + ((arrivalWindow.at(-1)! - arrivalWindow.at(-2)!) * (index + 1)) / 7
    return Math.max(0, Number(projected.toFixed(2)))
  })

  const start = new Date(startDate)
  const points: ForecastPoint[] = prices.map((price, index) => {
    const date = new Date(start)
    date.setUTCDate(start.getUTCDate() + index)
    return {
      date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }),
      price: { provenance: 'Forecast', value: price, limitation: 'Deterministic mock trailing-average projection.' },
      arrival: { provenance: 'Forecast', value: arrivals[index], limitation: 'Deterministic mock trailing-average projection.' },
    }
  })

  const latestPositivePrice = validPrices.at(-1)!
  const priceTrendDeltaPercent = latestPositivePrice > 0
    ? ((prices.at(-1)! - latestPositivePrice) / latestPositivePrice) * 100
    : 0

  return {
    prices: { provenance: 'Forecast', value: prices, limitation: 'No model accuracy claim; deterministic mock projection.' },
    arrivals: { provenance: 'Forecast', value: arrivals, limitation: 'Mock arrival projection; not demand.' },
    points,
    cumulativeArrival: Number(arrivals.reduce((sum, value) => sum + value, 0).toFixed(2)),
    priceTrendDeltaPercent: Number(priceTrendDeltaPercent.toFixed(2)),
    method: 'Deterministic trailing average',
    freshness,
    leakageGuard: 'Prior-baseline-only',
  }
}
