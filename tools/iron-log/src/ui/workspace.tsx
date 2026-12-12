'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Chip, cn, type ToolWorkspaceProps } from '@onlydesk/tool-ui-kit'
import { IronOmniBar, KNURL_BG, RestTimer, useIronSessions, type IronRow } from './shared'
import { useOracle } from './desk-icon'

/**
 * Iron Log workspace — knurled steel on warm wood. Left: the bar, the Oracle,
 * the rest ring, recent sessions. Right: the progressive-overload curve, a
 * heartbeat of total volume over time drawn as a smooth glowing line.
 */
export const ToolWorkspace = (_props: ToolWorkspaceProps) => {
  const { records, sessions } = useIronSessions()
  const oracle = useOracle()
  const [resting, setResting] = useState(false)

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-5 lg:flex-row lg:overflow-hidden">
      {/* Left: logging */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line/10 p-4 lg:w-[42%] lg:overflow-y-auto" style={KNURL_BG}>
        <IronOmniBar oracle={oracle.data} onLogged={() => setResting(true)} />
        <RestTimer active={resting} onDone={() => setResting(false)} />

        <div className="space-y-2">
          <p className="engraved">Recent sessions</p>
          {records.isLoading && <p className="text-xs text-ink-dim/60">chalking up…</p>}
          {!records.isLoading && sessions.length === 0 && <p className="py-4 text-center text-xs italic text-ink-dim/60">No iron has been logged. The Oracle has nothing to prophesy about.</p>}
          {[...sessions].reverse().slice(0, 10).map((s) => (
            <SessionCard key={s.id} session={s} />
          ))}
        </div>
      </div>

      {/* Right: the overload curve */}
      <div className="flex min-h-[320px] flex-1 flex-col rounded-2xl border border-line/10 bg-pane/[0.03] p-4">
        <div className="mb-2 flex items-baseline justify-between">
          <p className="engraved">Progressive overload — total volume</p>
          <span className="text-[10px] text-ink-dim/60">{sessions.length} sessions</span>
        </div>
        <VolumeChart sessions={sessions} />
      </div>
    </div>
  )
}

const SessionCard = ({ session }: { session: IronRow }) => (
  <div className="rounded-xl border border-line/[0.08] bg-pane/[0.04] px-3 py-2">
    <div className="flex items-center justify-between">
      <span className="text-xs text-ink">{session.date}</span>
      <span className="flex items-center gap-1.5">
        {(session.payload?.muscleGroups ?? []).slice(0, 2).map((m) => (
          <Chip key={m}>{m}</Chip>
        ))}
        <span className="text-[10px] tabular-nums text-accent">{((session.payload?.volume ?? 0) / 1000).toFixed(1)}t</span>
      </span>
    </div>
    <p className="mt-1 truncate text-[10px] text-ink-dim/70">{(session.payload?.exercises ?? []).map((e) => `${e.exercise} ${e.weight}×${e.sets}×${e.reps}`).join(' · ')}</p>
  </div>
)

/** Catmull-Rom → cubic bezier: a smooth heartbeat line through volume points. */
const smoothPath = (pts: { x: number; y: number }[]): string => {
  if (pts.length < 2) return ''
  const d: string[] = [`M ${pts[0]!.x} ${pts[0]!.y}`]
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!
    const p1 = pts[i]!
    const p2 = pts[i + 1]!
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d.push(`C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`)
  }
  return d.join(' ')
}

const VolumeChart = ({ sessions }: { sessions: IronRow[] }) => {
  const W = 640
  const H = 220
  const PAD = 18

  const { path, area, pts } = useMemo(() => {
    const vols = sessions.map((s) => ({ date: s.date, v: s.payload?.volume ?? 0 })).filter((p) => p.v > 0)
    if (vols.length < 2) return { path: '', area: '', pts: [] as { x: number; y: number; v: number; date: string }[] }
    const max = Math.max(...vols.map((p) => p.v)) * 1.15
    const pts = vols.map((p, i) => ({
      x: PAD + (i / (vols.length - 1)) * (W - PAD * 2),
      y: H - PAD - (p.v / max) * (H - PAD * 2),
      v: p.v,
      date: p.date,
    }))
    const path = smoothPath(pts)
    const area = `${path} L ${pts[pts.length - 1]!.x} ${H - 4} L ${pts[0]!.x} ${H - 4} Z`
    return { path, area, pts }
  }, [sessions])

  if (!path) return <p className="flex flex-1 items-center justify-center text-xs italic text-ink-dim/60">Two sessions minimum before the curve has anything to say.</p>

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="min-h-0 w-full flex-1" preserveAspectRatio="none">
      <defs>
        <linearGradient id="iron-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--accent) / 0.25)" />
          <stop offset="100%" stopColor="hsl(var(--accent) / 0)" />
        </linearGradient>
      </defs>
      {/* faint steel gridlines */}
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={PAD} x2={W - PAD} y1={H * f} y2={H * f} stroke="hsl(var(--line) / 0.07)" strokeWidth="1" />
      ))}
      <path d={area} fill="url(#iron-fill)" />
      <motion.path
        d={path}
        fill="none"
        stroke="hsl(var(--accent))"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, ease: [0.3, 0.8, 0.3, 1] }}
        style={{ filter: 'drop-shadow(0 0 8px hsl(var(--accent) / 0.55))' }}
      />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3" fill="hsl(var(--accent))" className={cn(i === pts.length - 1 && 'animate-pulse')}>
            <title>{`${p.date} — ${(p.v / 1000).toFixed(2)}t`}</title>
          </circle>
        </g>
      ))}
    </svg>
  )
}
