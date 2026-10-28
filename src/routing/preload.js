// preload.js
// Start downloading a page's code when the user hovers its menu link, so the click feels instant.
import { matchRoutes } from 'react-router-dom'

let routes = []

export function registerRoutes(routeTree) {
  routes = routeTree
}

export function preloadPath(path) {
  if (!path || !routes.length) return
  for (const m of matchRoutes(routes, path) || []) {
    const preload = m.route.element?.type?.preload
    if (preload) preload().catch(() => {})
  }
}
