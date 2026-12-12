'use client'

import { useEffect, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { Dumbbell, Loader2 } from 'lucide-react'
import { asApiError, cn, useInvokeAction, useScopeRecords } from '@onlydesk/tool-ui-kit'
import type { IronSession, OracleOutput } from '../handlers/iron'

/** Dark knurled steel — diagonal cross-hatch, barely-there, layered over the pane. */
export const KNURL_BG: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath d='M0 8L8 0M-2 2L2 -2M6 10L10 6' stroke='%23000' stroke-opacity='0.35' stroke-width='1'/%3E%3Cpath d='M0 0L8 8M-2 6L2 10M6 -2L10 2' stroke='%23b8c4d0' stroke-opacity='0.05' stroke-width='1'/%3E%3C/svg%3E\")",
}

export type IronRow = { id: string; date: string; type: string; payload?: { kind?: string; volume?: number; muscleGroups?: string[]; exercises?: { exercise: string; weight: number; sets: number; reps: number }[] } }

/** All iron-log sessions, oldest → newest. */
export const useIronSessions = () => {
  const records = useScopeRecords('health_log')
  const sessions = ((records.data ?? []) as unknown as IronRow[])
    .filter((r) => r.type === 'workout' && (r.payload?.kind === 'iron_log' || (r.payload?.exercises?.length ?? 0) > 0))
    .sort((a, b) => a.date.localeCompare(b.date))
  return { records, sessions }
}

/** The Omni-Bar for sets, with the Oracle's ghost suggestion riding above it. */
export const IronOmniBar = ({ oracle, onLogged, compact }: { oracle: OracleOutput | undefined; onLogged: (s: IronSession) => void; compact?: boolean }) => {
  const invoke = useInvokeAction()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setError(null)
    try {
      const inv = await invoke.mutateAsync({ toolId: 'iron-log', actionId: 'parse-workout', input: { text: t } })
      if (inv.status === 'failed') {
        setError(inv.error ?? 'Could not read those sets.')
        return
      }
      setText('')
      const out = inv.output as { session?: IronSession } | null
      if (out?.session) onLogged(out.session)
    } catch (err) {
      setError(asApiError(err).message)
    }
  }

  return (
    <form onSubmit={submit} onPointerDownCapture={(e) => e.stopPropagation()} className="space-y-1">
      {/* The Oracle's ghost text */}
      {oracle?.suggestion && (
        <p className="px-1 text-[10px] italic text-ink-dim/55">
          <span className="text-accent/70">◈ </span>
          {oracle.suggestion}
        </p>
      )}
      <div className={cn('flex items-center gap-2 rounded-xl border border-line/[0.12] bg-pane/[0.05] px-3 backdrop-blur-md transition-colors focus-within:border-accent/50', compact ? 'h-8' : 'h-10')}>
        {invoke.isPending ? <Loader2 size={13} className="shrink-0 animate-spin text-accent" /> : <Dumbbell size={13} className="shrink-0 text-accent/70" />}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={compact ? 'Squats 100kg 3x5 RPE 8…' : '"Squats 100kg 3x5, RPE 8. Leg press 200kg 4x10" — type it like you’d say it'}
          disabled={invoke.isPending}
          className="w-full bg-transparent text-xs text-ink placeholder:text-ink-dim/45 outline-none"
          aria-label="Log sets in natural language"
        />
      </div>
      {error && <p className="px-1 text-[10px] text-clay-soft">{error}</p>}
    </form>
  )
}

const REST_SECONDS = 90

/**
 * The rest ring — 90 seconds on a circular SVG gauge. As the timer enters its
 * final quarter, a desk-wide red-amber glow breathes in via a motion value
 * (opacity-only on a fixed layer; the desk itself seems to urge you up).
 */
export const RestTimer = ({ active, onDone }: { active: boolean; onDone: () => void }) => {
  const t = useMotionValue(0)
  const R = 26
  const C = 2 * Math.PI * R
  const dashOffset = useTransform(t, (v) => C * (1 - v))
  const seconds = useTransform(t, (v) => `${Math.max(0, Math.ceil(REST_SECONDS * (1 - v)))}`)
  // The ambient urgency: silent for 60s, then a rising red-amber wash.
  const ambient = useTransform(t, [0, 0.66, 0.85, 1], [0, 0, 0.1, 0.26])

  useEffect(() => {
    if (!active) {
      t.set(0)
      return
    }
    const controls = animate(t, 1, {
      duration: REST_SECONDS,
      ease: 'linear',
      onComplete: () => {
        t.set(0)
        onDone()
      },
    })
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  if (!active) return null
  return (
    <>
      {/* Desk-wide pulse as rest runs out — fixed, opacity-only, pointer-transparent */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 animate-pulse"
        style={{ opacity: ambient, background: 'radial-gradient(ellipse 70% 60% at 50% 80%, rgba(224,90,60,0.5) 0%, rgba(255,160,70,0.2) 40%, transparent 70%)' }}
      />
      <div className="relative flex items-center gap-3">
        <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
          <circle cx="32" cy="32" r={R} fill="none" stroke="hsl(var(--line) / 0.12)" strokeWidth="5" />
          <motion.circle cx="32" cy="32" r={R} fill="none" stroke="hsl(var(--accent))" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} style={{ strokeDashoffset: dashOffset, filter: 'drop-shadow(0 0 6px hsl(var(--accent) / 0.6))' }} />
        </svg>
        <div className="absolute left-0 top-0 flex h-16 w-16 items-center justify-center">
          <motion.span className="rotate-0 text-sm tabular-nums text-ink">{seconds}</motion.span>
        </div>
        <p className="text-xs italic text-ink-dim/70">Rest. The plates aren’t going anywhere.</p>
      </div>
    </>
  )
}
