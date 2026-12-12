'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SessionProvider, useSession } from 'next-auth/react'
import { ToolHostProvider } from '@onlydesk/tool-ui-kit'
import { useState, type ReactNode } from 'react'
import { api, setApiToken } from '@/lib/api'

/**
 * Feeds the NestJS Bearer token from the NextAuth session into the api-client
 * BEFORE any query can fire: children don't render until the session is
 * resolved, which kills the unauthenticated-first-fetch race.
 */
const SessionBridge = ({ children }: { children: ReactNode }) => {
  const session = useSession()
  setApiToken(session.data?.apiAccessToken ?? null)
  if (session.status === 'loading') return <div className="min-h-screen" />
  return <>{children}</>
}

export const QueryProvider = ({ children }: { children: ReactNode }) => {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }))
  return (
    <SessionProvider>
      <SessionBridge>
        <QueryClientProvider client={client}>
          {/* The harness hands its configured API client to every tool surface. */}
          <ToolHostProvider api={api}>{children}</ToolHostProvider>
        </QueryClientProvider>
      </SessionBridge>
    </SessionProvider>
  )
}
