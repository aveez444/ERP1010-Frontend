// src/utils/currencyUtils.js

export const getCurrencySymbol = (curr) => {
  if (!curr) return '₹'
  const c = String(curr).trim().toUpperCase()
  if (c === 'EUR' || c === '€') return '€'
  if (c === 'USD' || c === '$') return '$'
  if (c === 'GBP' || c === '£') return '£'
  if (c === 'INR' || c === '₹') return '₹'
  if (c === 'AED') return 'AED '
  if (c === 'SAR') return 'SAR '
  return c + ' '
}

export const getCurrencyCode = (curr) => {
  if (!curr) return 'INR'
  const c = String(curr).trim().toUpperCase()
  if (c === '€') return 'EUR'
  if (c === '$') return 'USD'
  if (c === '£') return 'GBP'
  if (c === '₹') return 'INR'
  return c
}

export const formatCurrency = (val, curr = 'INR') => {
  if (!val && val !== 0) return '—'
  const sym = getCurrencySymbol(curr)
  return `${sym}${Number(val).toLocaleString('en-IN')}`
}
