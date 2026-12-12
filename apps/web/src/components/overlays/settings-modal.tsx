'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { signOut } from 'next-auth/react'
import { Check, Loader2, LogOut, UserRound, X } from 'lucide-react'
import { Field, GlassButton, GlassInput, GlassTextarea } from '@/components/ui/glass'
import { ImagePlaceholder } from '@/components/ui/image-placeholder'
import { api } from '@/lib/api'
import { asApiError, unwrap } from '@/lib/errors'
import { useSession as useMe } from '@/hooks/use-auth'

/**
 * Account Settings — username (required), avatar slot, bio. Saving writes the
 * NestJS profile AND mirrors identity into a `profile` custom context store in
 * Core Personal, so any tool granted `profile` instantly knows who it serves.
 */
export const SettingsModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const me = useMe()
  const qc = useQueryClient()
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (me.data) {
      setUsername(me.data.username ?? '')
      setName(me.data.name ?? '')
      setBio(me.data.bio ?? '')
    }
  }, [me.data, open])

  const save = useMutation({
    mutationFn: async () => {
      if (!username.trim()) throw Object.assign(new Error('Username is required'), { code: 'VALIDATION_FAILED' })
      const user = await unwrap(api.auth.updateProfile({ username: username.trim(), bio: bio.trim(), name: name.trim() || undefined }))
      await syncProfileToContext(user.username ?? username.trim(), user.name, bio.trim())
      return user
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auth', 'me'] })
      qc.invalidateQueries({ queryKey: ['context'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    },
    onError: (e) => setError(asApiError(e).message),
  })

  /** Context Store synergy: identity lives in a `profile` custom store (Core Personal → Custom). */
  const syncProfileToContext = async (uname: string, displayName: string, bioText: string) => {
    // Ensure the store exists (idempotent: CONFLICT means it's already there).
    const created = await api.context.createSchema({
      key: 'profile',
      name: 'Profile',
      description: 'Who you are — synced from Settings',
      fields: [
        { name: 'name', label: 'Name', type: 'string', required: true },
        { name: 'username', label: 'Username', type: 'string' },
        { name: 'bio', label: 'Bio', type: 'text' },
      ],
    })
    if (!created.ok && created.error.code !== 'CONFLICT') throw new Error(created.error.message)

    const data = { name: displayName, username: uname, ...(bioText ? { bio: bioText } : {}) }
    const records = await unwrap(api.context.listRecords('profile', { limit: 1 }))
    if (records[0]) await unwrap(api.context.update('profile', records[0].id, data))
    else await unwrap(api.context.createRecord('profile', data))
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} className="absolute inset-0 bg-[#0c0602]/55 backdrop-blur-[3px]" />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 20 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className="pane-edge relative w-full max-w-md overflow-hidden rounded-3xl border border-line/[0.14] bg-[#1c1109]/90 shadow-[0_28px_110px_rgba(8,4,0,0.7)] backdrop-blur-xl"
            role="dialog"
            aria-label="Account settings"
          >
            <header className="flex items-center gap-3 border-b border-line/[0.08] px-6 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line/10 bg-pane/[0.07] text-accent">
                <UserRound size={16} strokeWidth={1.7} />
              </span>
              <div className="flex-1">
                <h2 className="font-display text-base text-ink">Your nameplate</h2>
                <p className="text-[11px] italic text-ink-dim">Saved here, known by every tool you allow</p>
              </div>
              <GlassButton variant="ghost" size="icon" onClick={onClose} aria-label="Close settings">
                <X size={16} />
              </GlassButton>
            </header>

            <div className="space-y-4 px-6 py-5">
              <div className="flex items-center gap-4">
                {/* TODO(asset): avatar upload — wire to object storage; for now the
                    Polaroid slot. Square crop, ~256px. */}
                <span className="relative shrink-0 -rotate-2 rounded-[3px] border-4 border-[#f3ead9] bg-[#f3ead9] shadow-[0_6px_16px_rgba(8,4,0,0.5)]">
                  <ImagePlaceholder description="Avatar upload (Polaroid crop)" className="h-16 w-16 rounded-none border-0 bg-[#2a1c10]/20" />
                </span>
                <div className="min-w-0 flex-1 space-y-2.5">
                  <Field label="Username *">
                    <GlassInput value={username} onChange={(e) => setUsername(e.target.value)} placeholder="shiv_builds" />
                  </Field>
                </div>
              </div>

              <Field label="Display name">
                <GlassInput value={name} onChange={(e) => setName(e.target.value)} placeholder="How the desk greets you" />
              </Field>

              <Field label="Bio" hint="One honest paragraph. The AI reads this.">
                <GlassTextarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} placeholder="Fullstack engineer; ships at night under a brass lamp." />
              </Field>

              {error && <p className="rounded-lg border border-clay/25 bg-clay/10 px-3 py-2 text-xs text-clay-soft">{error}</p>}

              <div className="flex items-center gap-2 pt-1">
                <GlassButton variant="accent" className="flex-1" onClick={() => { setError(null); save.mutate() }} disabled={save.isPending}>
                  {save.isPending ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} className="text-moss-soft" /> : null}
                  {saved ? 'Etched' : 'Save nameplate'}
                </GlassButton>
                <GlassButton variant="ghost" onClick={() => signOut({ callbackUrl: '/' })} aria-label="Sign out">
                  <LogOut size={14} /> Sign out
                </GlassButton>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
