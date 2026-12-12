import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    /** NestJS-issued access token; the api-client sends it as Bearer. */
    apiAccessToken?: string
    user: { id: string } & DefaultSession['user']
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId?: string
    apiAccessToken?: string
    apiRefreshToken?: string
    apiTokenIssuedAt?: number
  }
}
