// src/utils/currency.js

export function getCurrency(obj) {
  if (!obj) return 'INR'
  if (typeof obj === 'string') return obj
  return obj.currency || obj.enquiry_currency || 'INR'
}

export function getCurrencySymbol(obj) {
  const c = getCurrency(obj)
  return c === 'INR' ? '₹' : `${c} `
}

export function formatCurrency(value, obj = 'INR') {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (isNaN(num)) return '—'
  const symbol = getCurrencySymbol(obj)
  return `${symbol}${num.toLocaleString('en-IN')}`
}

export function formatQuoteAmount(value, obj = 'INR') {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  if (isNaN(num)) return null
  const curr = getCurrency(obj)
  return `${curr} ${num.toLocaleString('en-IN')}/-`
}
