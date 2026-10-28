// cachedGet.js — drop-in for api.get() on screens people re-open a lot.
// A second visit within 30 s is answered from memory (no network, no spinner). Any save anywhere
// (POST / PUT / PATCH / DELETE, see axios.js) empties the cache, so nobody sees data older than their own edits.
import api from './axios'
import { queryClient } from './queryClient'

export function cachedGet(url, config = {}) {
  return queryClient
    .fetchQuery({
      queryKey: ['GET', url, config.params ?? null],
      queryFn: () => api.get(url, config).then(r => ({ data: r.data, status: r.status, headers: r.headers })),
    })
    // hand out a copy so a screen that sorts or edits the list can't change the cached one
    .then(r => ({ ...r, data: structuredClone(r.data) }))
}
