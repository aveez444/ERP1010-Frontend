// useServerList.js
// Fast list screens: the server filters and pages, React Query caches each page,
// so revisiting a list (or going back a page) shows instantly and refreshes quietly.
import { useEffect, useState } from 'react'
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import api from './axios'

// Drop empty filters and turn arrays into "A,B" so the URL (and cache key) stays clean
export function cleanParams(params = {}) {
  const out = {}
  Object.entries(params).forEach(([k, v]) => {
    if (v === '' || v == null || v === false) return
    if (Array.isArray(v)) { if (v.length) out[k] = v.join(','); return }
    out[k] = v
  })
  return out
}

// Waits until the user stops typing before the value changes (saves a request per key press)
export function useDebounced(value, ms = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

// Current page that jumps back to 1 whenever the filters (resetKey) change
export function usePageReset(resetKey) {
  const [state, setState] = useState({ key: resetKey, page: 1 })
  const page = state.key === resetKey ? state.page : 1
  const setPage = (p) => setState({ key: resetKey, page: typeof p === 'function' ? p(page) : p })
  return [page, setPage]
}

export function useServerList(url, params, { page = 1, pageSize = 25 } = {}) {
  const queryClient = useQueryClient()
  const filters = cleanParams(params)
  const query = useQuery({
    queryKey: [url, filters, page, pageSize],
    queryFn: () => api.get(url, { params: { ...filters, page, page_size: pageSize } }).then(r => r.data),
    placeholderData: keepPreviousData,   // keep showing the old page while the next one loads
  })
  const data = query.data
  const isArray = Array.isArray(data)
  const rows = isArray ? data : (data?.results ?? [])
  const count = isArray ? data.length : (data?.count ?? 0)
  return {
    rows,
    count,
    data,                                   // full response, e.g. data.status_counts
    totalPages: Math.max(1, Math.ceil(count / pageSize)),
    loading: query.isPending,               // nothing to show yet
    fetching: query.isFetching,             // refreshing in the background
    reload: () => queryClient.invalidateQueries({ queryKey: [url] }),
  }
}

// Every row matching the filters (no paging) — for print / CSV / PDF export
export function fetchAllRows(url, params) {
  return api.get(url, { params: cleanParams(params) }).then(r => r.data?.results || (Array.isArray(r.data) ? r.data : []))
}
