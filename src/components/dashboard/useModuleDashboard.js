// components/dashboard/useModuleDashboard.js
// Loads GET /api/dashboard/module/<module>/ (apps/dashboard/services/modules.py) for a module dashboard.
import { useCallback, useEffect, useState } from 'react'
import api from '../../api/axios'

export function useModuleDashboard(module) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    api.get(`/dashboard/module/${module}/`)
      .then(r => { if (alive) setState({ data: r.data?.data || r.data, error: null, loading: false }) })
      .catch(e => {
        if (alive) setState(s => ({ ...s, loading: false,
          error: e.response?.status === 403 ? 'This dashboard is for managers.' : 'Could not load the dashboard. Press Refresh to try again.' }))
      })
    return () => { alive = false }
  }, [module, tick])

  const reload = useCallback(() => {
    setState(s => ({ ...s, loading: true, error: null }))
    setTick(t => t + 1)
  }, [])

  return { ...state, reload }
}
