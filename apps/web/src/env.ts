import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

export const env = createEnv({
  server: {
    /** NextAuth JWT encryption secret. */
    AUTH_SECRET: z.string().min(16).default('dev-auth-secret-change-me-please'),
    /** Where the Next server reaches the API (server-to-server). */
    API_INTERNAL_URL: z.string().url().default('http://localhost:4000/api'),
    /** Shared secret for /auth/oauth-sync — must match the API's. */
    AUTH_SYNC_SECRET: z.string().min(16).default('dev-auth-sync-secret-change-me'),
    AUTH_GOOGLE_ID: z.string().optional(),
    AUTH_GOOGLE_SECRET: z.string().optional(),
    AUTH_FACEBOOK_ID: z.string().optional(),
    AUTH_FACEBOOK_SECRET: z.string().optional(),
  },
  client: {
    NEXT_PUBLIC_API_URL: z.string().url(),
  },
  runtimeEnv: {
    AUTH_SECRET: process.env.AUTH_SECRET,
    API_INTERNAL_URL: process.env.API_INTERNAL_URL,
    AUTH_SYNC_SECRET: process.env.AUTH_SYNC_SECRET,
    AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET,
    AUTH_FACEBOOK_ID: process.env.AUTH_FACEBOOK_ID,
    AUTH_FACEBOOK_SECRET: process.env.AUTH_FACEBOOK_SECRET,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  emptyStringAsUndefined: true,
})
