import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import Facebook from 'next-auth/providers/facebook'
import { env } from '@/env'

/**
 * NextAuth v5 (App Router) bridged to the NestJS identity backend.
 *
 * The NestJS user remains the source of truth: every sign-in path ends in a
 * NestJS-issued access token riding inside the NextAuth JWT, and the
 * api-client sends it as a Bearer header. OAuth users are upserted via the
 * secret-guarded /auth/oauth-sync endpoint; expired API tokens are refreshed
 * transparently inside the jwt callback.
 */

type NestAuthResult = { user: { id: string; email: string; name: string; avatarUrl: string | null }; tokens: { accessToken: string; refreshToken: string } }

const nestSignIn = async (email: string, password: string): Promise<NestAuthResult | null> => {
  const res = await fetch(`${env.API_INTERNAL_URL}/auth/sign-in`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return res.ok ? ((await res.json()) as NestAuthResult) : null
}

const nestOAuthSync = async (provider: 'google' | 'facebook', profile: { email: string; name: string; avatarUrl?: string | null }): Promise<NestAuthResult | null> => {
  const res = await fetch(`${env.API_INTERNAL_URL}/auth/oauth-sync`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-auth-sync-secret': env.AUTH_SYNC_SECRET },
    body: JSON.stringify({ provider, email: profile.email, name: profile.name, avatarUrl: profile.avatarUrl ?? undefined }),
  })
  return res.ok ? ((await res.json()) as NestAuthResult) : null
}

const nestRefresh = async (refreshToken: string): Promise<{ accessToken: string; refreshToken: string } | null> => {
  const res = await fetch(`${env.API_INTERNAL_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })
  return res.ok ? ((await res.json()) as { accessToken: string; refreshToken: string }) : null
}

/** NestJS access tokens live 15m; refresh two minutes early. */
const API_TOKEN_TTL_MS = 13 * 60 * 1000

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: env.AUTH_SECRET,
  session: { strategy: 'jwt' },
  pages: { signIn: '/auth/sign-in' },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (creds) => {
        const email = typeof creds?.email === 'string' ? creds.email : ''
        const password = typeof creds?.password === 'string' ? creds.password : ''
        if (!email || !password) return null
        const result = await nestSignIn(email, password)
        if (!result) return null
        return {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
          image: result.user.avatarUrl,
          apiAccessToken: result.tokens.accessToken,
          apiRefreshToken: result.tokens.refreshToken,
        }
      },
    }),
    // OAuth providers activate the moment their keys land in .env.local.
    ...(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET ? [Google({ clientId: env.AUTH_GOOGLE_ID, clientSecret: env.AUTH_GOOGLE_SECRET })] : []),
    ...(env.AUTH_FACEBOOK_ID && env.AUTH_FACEBOOK_SECRET ? [Facebook({ clientId: env.AUTH_FACEBOOK_ID, clientSecret: env.AUTH_FACEBOOK_SECRET })] : []),
  ],
  callbacks: {
    authorized: ({ auth: session }) => Boolean(session?.user),
    jwt: async ({ token, user, account }) => {
      // First sign-in via credentials: tokens came back from authorize().
      if (user && 'apiAccessToken' in user) {
        const u = user as unknown as { id?: string; apiAccessToken: string; apiRefreshToken: string }
        token.userId = u.id
        token.apiAccessToken = u.apiAccessToken
        token.apiRefreshToken = u.apiRefreshToken
        token.apiTokenIssuedAt = Date.now()
      }
      // First sign-in via OAuth: upsert into NestJS and take its tokens.
      if (account && (account.provider === 'google' || account.provider === 'facebook') && token.email) {
        const synced = await nestOAuthSync(account.provider, { email: token.email, name: token.name ?? token.email, avatarUrl: typeof token.picture === 'string' ? token.picture : null })
        if (synced) {
          token.userId = synced.user.id
          token.apiAccessToken = synced.tokens.accessToken
          token.apiRefreshToken = synced.tokens.refreshToken
          token.apiTokenIssuedAt = Date.now()
        }
      }
      // Keep the NestJS token fresh across the NextAuth session's lifetime.
      const issuedAt = typeof token.apiTokenIssuedAt === 'number' ? token.apiTokenIssuedAt : 0
      if (token.apiRefreshToken && Date.now() - issuedAt > API_TOKEN_TTL_MS) {
        const refreshed = await nestRefresh(token.apiRefreshToken as string)
        if (refreshed) {
          token.apiAccessToken = refreshed.accessToken
          token.apiRefreshToken = refreshed.refreshToken
          token.apiTokenIssuedAt = Date.now()
        }
      }
      return token
    },
    session: ({ session, token }) => {
      session.apiAccessToken = token.apiAccessToken as string | undefined
      if (typeof token.userId === 'string' && session.user) session.user.id = token.userId
      return session
    },
  },
})
