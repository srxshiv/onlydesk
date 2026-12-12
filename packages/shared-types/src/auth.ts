export type User = {
  id: string
  email: string
  name: string
  /** Public handle, required once the user opens Settings. */
  username: string | null
  bio: string | null
  avatarUrl: string | null
  createdAt: string
  updatedAt: string
}

export type UpdateProfileInput = {
  username: string
  bio?: string
  name?: string
  avatarUrl?: string | null
}

export type AuthProvider = 'google' | 'github' | 'facebook' | 'email'

export type SignUpInput = {
  email: string
  password: string
  name: string
}

export type SignInInput = {
  email: string
  password: string
}

export type AuthTokens = {
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: string
}

export type SessionUser = User & {
  providers: AuthProvider[]
}
