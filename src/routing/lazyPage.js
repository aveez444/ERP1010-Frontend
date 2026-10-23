// lazyPage.js
// Pages are downloaded only when first opened (code splitting), instead of all 270 screens up front.
import { lazy } from 'react'

const RELOAD_KEY = 'apocorp_chunk_reload_at'

// After a new release the old page files are gone from the server. If a page fails to download,
// reload once so the browser picks up the new build (guarded so it can never loop).
function reloadOnce(err) {
  let last = 0
  try { last = Number(sessionStorage.getItem(RELOAD_KEY) || 0) } catch { /* storage blocked */ }
  if (Date.now() - last > 15000) {
    try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())) } catch { /* storage blocked */ }
    window.location.reload()
    return new Promise(() => {})        // keep the skeleton up while the page reloads
  }
  throw err
}

// lazyPage(() => import('./pages/X'))                 → default export
// lazyPage(() => import('./pages/Y'), 'BalanceSheet')  → named export
export function lazyPage(importer, exportName = 'default') {
  let promise = null
  const load = () => {
    promise = promise || importer()
      .then(m => ({ default: m[exportName] }))
      .catch(err => { promise = null; return reloadOnce(err) })
    return promise
  }
  const Page = lazy(load)
  Page.preload = load                    // used by the sidebar to fetch a page before it is clicked
  return Page
}
