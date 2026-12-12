import { createApiClient } from '@onlydesk/api-client'
import { env } from '@/env'

/**
 * The NestJS Bearer token, fed by the NextAuth session (see SessionBridge in
 * the providers). Module-level so the singleton client always reads the
 * freshest token without rebuilding.
 */
let apiAccessToken: string | null = null
export const setApiToken = (token: string | null) => {
  apiAccessToken = token
}

export const api = createApiClient({
  baseUrl: env.NEXT_PUBLIC_API_URL,
  getAccessToken: () => apiAccessToken,
  onUnauthenticated: () => {
    if (typeof window !== 'undefined') window.location.href = '/auth/sign-in'
  },
})
