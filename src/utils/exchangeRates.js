// src/utils/exchangeRates.js
import { useState, useEffect, useCallback } from 'react'

const CACHE_KEY = 'apocorp_live_exchange_rates'
const CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes

// Safe default fallback rates if offline
export const DEFAULT_RATES = {
  USD: 95.44,
  EUR: 110.86,
  GBP: 129.03,
}

export async function fetchLiveExchangeRates(force = false) {
  if (!force) {
    try {
      const cached = sessionStorage.getItem(CACHE_KEY)
      if (cached) {
        const data = JSON.parse(cached)
        if (Date.now() - data.timestamp < CACHE_TTL_MS && data.rates) {
          return {
            rates: data.rates,
            updatedAt: new Date(data.timestamp),
            isLive: true,
          }
        }
      }
    } catch {
      // sessionStorage might fail in private mode
    }
  }

  // 1. Primary source: open.er-api.com
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-cache' })
    if (res.ok) {
      const data = await res.json()
      if (data && data.rates && data.rates.INR) {
        const inr = Number(data.rates.INR)
        const eur = Number(data.rates.EUR)
        const gbp = Number(data.rates.GBP)

        const calculated = {
          USD: Number(inr.toFixed(2)),
          EUR: eur ? Number((inr / eur).toFixed(2)) : DEFAULT_RATES.EUR,
          GBP: gbp ? Number((inr / gbp).toFixed(2)) : DEFAULT_RATES.GBP,
        }

        try {
          sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ rates: calculated, timestamp: Date.now() })
          )
        } catch {}

        return {
          rates: calculated,
          updatedAt: new Date(),
          isLive: true,
        }
      }
    }
  } catch (err) {
    console.warn('Failed to fetch from open.er-api.com, trying fallback...', err)
  }

  // 2. Secondary source: frankfurter.app
  try {
    const res = await fetch('https://api.frankfurter.app/latest?to=INR', { cache: 'no-cache' })
    if (res.ok) {
      const data = await res.json()
      if (data && data.rates && data.rates.INR) {
        const eurToInr = Number(data.rates.INR)

        let usdToInr = DEFAULT_RATES.USD
        try {
          const usdRes = await fetch('https://api.frankfurter.app/latest?from=USD&to=INR')
          if (usdRes.ok) {
            const usdData = await usdRes.json()
            if (usdData?.rates?.INR) usdToInr = Number(usdData.rates.INR)
          }
        } catch {}

        let gbpToInr = DEFAULT_RATES.GBP
        try {
          const gbpRes = await fetch('https://api.frankfurter.app/latest?from=GBP&to=INR')
          if (gbpRes.ok) {
            const gbpData = await gbpRes.json()
            if (gbpData?.rates?.INR) gbpToInr = Number(gbpData.rates.INR)
          }
        } catch {}

        const calculated = {
          USD: Number(usdToInr.toFixed(2)),
          EUR: Number(eurToInr.toFixed(2)),
          GBP: Number(gbpToInr.toFixed(2)),
        }

        try {
          sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ rates: calculated, timestamp: Date.now() })
          )
        } catch {}

        return {
          rates: calculated,
          updatedAt: new Date(),
          isLive: true,
        }
      }
    }
  } catch (err) {
    console.warn('Failed to fetch from frankfurter.app', err)
  }

  // 3. Fallback
  return {
    rates: DEFAULT_RATES,
    updatedAt: new Date(),
    isLive: false,
  }
}

export function useLiveExchangeRates() {
  const [rates, setRates] = useState(DEFAULT_RATES)
  const [loading, setLoading] = useState(false)
  const [isLive, setIsLive] = useState(false)
  const [updatedAt, setUpdatedAt] = useState(null)

  const loadRates = useCallback(async (force = false) => {
    setLoading(true)
    try {
      const result = await fetchLiveExchangeRates(force)
      setRates(result.rates)
      setIsLive(result.isLive)
      setUpdatedAt(result.updatedAt)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRates(false)
  }, [loadRates])

  const getRate = useCallback(
    curr => {
      if (!curr || curr === 'INR') return 1
      return rates[curr] || 1
    },
    [rates]
  )

  const convertToINR = useCallback(
    (amount, curr) => {
      const num = Number(amount)
      if (!num || isNaN(num)) return 0
      return Math.round(num * getRate(curr))
    },
    [getRate]
  )

  return {
    rates,
    loading,
    isLive,
    updatedAt,
    refresh: () => loadRates(true),
    getRate,
    convertToINR,
  }
}
