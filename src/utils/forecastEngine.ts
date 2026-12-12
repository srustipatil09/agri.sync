import type { ForecastPoint, Market, ProvenancedValue } from '../types/domain'

export interface SevenDayForecast {
  prices: ProvenancedValue<number[]>
  arrivals: ProvenancedValue<number[]>
  points: ForecastPoint[]
  cumulativeArrival: number
  priceTrendDeltaPercent: number
  method: 'Deterministic trailing average'
}

export function generateSevenDayForecast(
  market: Market,
  startDate = '2026-12-13',
): SevenDayForecast {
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
  }
}
