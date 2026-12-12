'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, UserPlus } from 'lucide-react'
import { asApiError, cn, useCreateRecord, useInvokeAction, useScopeRecords, useUpdateRecord, type ToolDeskIconProps } from '@onlydesk/tool-ui-kit'
import type { RelationshipEntry } from '@onlydesk/shared-types'
import type { ParsedInteraction } from '../handlers/crm'
import { daysSilent, isDecayed } from './rolodex'

const todayIso = () => new Date().toISOString().slice(0, 10)

/** Log a touchpoint: Gemini parses, then we merge into the existing card or mint a new one. */
export const useLogInteraction = () => {
  const invoke = useInvokeAction()
  const records = useScopeRecords('relationships')
  const create = useCreateRecord('relationships')
  const update = useUpdateRecord('relationships')

  const log = async (text: string): Promise<string> => {
    const inv = await invoke.mutateAsync({ toolId: 'personal-crm', actionId: 'parse-interaction', input: { text } })
    if (inv.status === 'failed') throw new Error(inv.error ?? 'Could not parse that.')
    const parsed = inv.output as unknown as ParsedInteraction
    const interaction = { date: todayIso(), note: parsed.note, tags: parsed.tags }
    const existing = ((records.data ?? []) as unknown as RelationshipEntry[]).find((r) => r.name.toLowerCase() === parsed.name.toLowerCase())
    if (existing) {
      await update.mutateAsync({ id: existing.id, patch: { lastContact: todayIso(), interactions: [...existing.interactions, interaction], tags: [...new Set([...existing.tags, ...parsed.tags])], pingDraft: null } })
      return `${parsed.name}'s card updated.`
    }
    await create.mutateAsync({ name: parsed.name, tags: parsed.tags, lastContact: todayIso(), decayDays: parsed.decayDays, interactions: [interaction], pingDraft: null, status: undefined } as never)
    return `${parsed.name} filed into the Rolodex.`
  }
  return { log, pending: invoke.isPending || create.isPending || update.isPending }
}

export const InteractionBar = ({ compact }: { compact?: boolean }) => {
  const { log, pending } = useLogInteraction()
  const [text, setText] = useState('')
  const [note, setNote] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setNote(null)
    try {
      setNote(await log(t))
      setText('')
      setTimeout(() => setNote(null), 2500)
    } catch (err) {
      setNote(asApiError(err).message)
    }
  }

  return (
    <form onSubmit={submit} onPointerDownCapture={(e) => e.stopPropagation()} className="space-y-1">
      <div className={cn('flex items-center gap-2 rounded-xl border border-line/[0.12] bg-pane/[0.05] px-3 backdrop-blur-md transition-colors focus-within:border-accent/50', compact ? 'h-8' : 'h-10')}>
        {pending ? <Loader2 size={13} className="shrink-0 animate-spin text-accent" /> : <UserPlus size={13} className="shrink-0 text-accent/70" />}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={compact ? 'Had coffee with Alex…' : '"Had coffee with Alex, discussed AI harnesses" — who did you see?'}
          disabled={pending}
          className="w-full bg-transparent text-xs text-ink placeholder:text-ink-dim/45 outline-none"
          aria-label="Log an interaction in natural language"
        />
      </div>
      {note && <p className="px-1 text-[10px] text-ink-dim">{note}</p>}
    </form>
  )
}

/** Desk widget — decayed contacts surface here with a worried clay glow. */
export const ToolDeskIcon = (_props: ToolDeskIconProps) => {
  const records = useScopeRecords('relationships')
  const contacts = (records.data ?? []) as unknown as RelationshipEntry[]
  const decayed = contacts.filter(isDecayed).sort((a, b) => daysSilent(b) - daysSilent(a))

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {decayed.length > 0 && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -inset-x-3.5 -top-[13px] h-[2px] rounded-full"
          style={{ background: 'linear-gradient(90deg, transparent, #d97a5f, transparent)', boxShadow: '0 0 12px rgba(217,122,95,0.8)' }}
          animate={{ opacity: [0.15, 0.8, 0.15] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {!records.isLoading && contacts.length === 0 && <li className="py-2 text-center text-[11px] italic text-ink-dim/60">Zero connections. Time to go outside.</li>}
        {decayed.slice(0, 3).map((c) => (
          <li key={c.id} className="flex items-center justify-between rounded-lg border border-clay/20 bg-clay/[0.07] px-2 py-1">
            <span className="truncate text-[11px] text-ink/90">{c.name}</span>
            <span className="shrink-0 text-[10px] tabular-nums text-clay-soft">{daysSilent(c)}d silent</span>
          </li>
        ))}
        {contacts.length > 0 && decayed.length === 0 && <li className="py-2 text-center text-[11px] italic text-ink-dim/60">Everyone’s warm. Socially solvent, look at you.</li>}
      </ul>
      <div className="pt-1.5">
        <InteractionBar compact />
      </div>
    </div>
  )
}
