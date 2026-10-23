// queryClient.js — the one shared cache for server data (React Query).
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,          // treat data as fresh for 30 s: re-opening a screen is instant
      gcTime: 10 * 60_000,        // keep unused pages in memory for 10 min
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})
