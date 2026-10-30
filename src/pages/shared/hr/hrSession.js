// pages/shared/hr/hrSession.js — "who am I in HR", shared by the ERP sidebar (HR menu) and HrProvider.
// Kept apart from hrCore.js so the sidebar does not pull the whole HR core into the first download.
import api from '../../../api/axios'

// "Who am I in HR" is asked by the ERP sidebar (to build the HR menu) and by HrProvider; one request per login serves both.
let mePromise = null
let meToken = null
export function loadHrMe({ fresh = false } = {}) {
  const token = localStorage.getItem('access_token')
  if (token !== meToken || fresh) { mePromise = null; meToken = token }   // another login in the same tab
  mePromise = mePromise || api.get('/hr/me/').then(r => r.data).catch(e => { mePromise = null; throw e })
  return mePromise
}

/** The same can / canAny / isManager / base that buildHrNav() needs, from a `me` answer (sidebar use). */
export function hrNavState(me, role) {
  const caps = new Set(me?.capabilities || [])
  return {
    base: `/${role === 'manager' ? 'manager' : 'employee'}/hr`,
    can: cap => caps.has(cap),
    canAny: (...cs) => cs.some(c => caps.has(c)),
    isManager: !!me?.is_line_manager,
  }
}
