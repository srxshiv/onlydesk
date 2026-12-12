'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Lock, Mail } from 'lucide-react'
import { signIn } from 'next-auth/react'
import { AuthError, AuthInput, AuthNotice, AuthShell, AuthSubmit, OAuthButtons } from '@/components/auth/auth-shell'

export default function SignIn() {
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '' })
  const [pending, setPending] = useState(false)
  const [authError, setAuthError] = useState<Error | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Validate on submit, not by disabling the button — autofill and password
  // managers don't always fire onChange, so a gated button can lock users out.
  const validate = (): string | null => {
    if (!form.email.includes('@')) return 'That email doesn’t look right.'
    if (form.password.length < 8) return 'Passwords are at least 8 characters.'
    return null
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Your desk is exactly how you left it."
      footer={
        <>
          New here?{' '}
          <Link href="/auth/sign-up" className="font-medium text-accent/90 transition-colors hover:text-accent">
            Get a desk
          </Link>
        </>
      }
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const problem = validate()
          setNotice(problem)
          if (problem) return
          setPending(true)
          setAuthError(null)
          const result = await signIn('credentials', { ...form, redirect: false })
          setPending(false)
          if (result?.error) setAuthError(Object.assign(new Error('Unauthorized'), { code: 'UNAUTHENTICATED' }))
          else router.push('/desk')
        }}
        className="space-y-4"
        noValidate
      >
        <AuthInput label="Email" icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoFocus />
        <AuthInput label="Password" icon={Lock} reveal autoComplete="current-password" placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <AuthNotice message={notice} />
        <AuthError error={authError} mode="sign-in" />
        <AuthSubmit pending={pending}>{pending ? 'Lighting the lamps…' : 'Sign in'}</AuthSubmit>
        <OAuthButtons />
      </form>
    </AuthShell>
  )
}
