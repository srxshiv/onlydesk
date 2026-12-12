'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@onlydesk/tool-ui-kit'
import type { WeaveOutput } from '../handlers/weave'

/** Corkboard texture — warm cork with noise, darker than the desk so it reads as a board ON the wood. */
const CORK_BG: React.CSSProperties = {
  background:
    "radial-gradient(circle at 30% 20%, rgba(120,80,40,0.25), transparent 60%), radial-gradient(circle at 70% 80%, rgba(90,60,30,0.2), transparent 55%), url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='90'%3E%3Cfilter id='c'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.55' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23c)' opacity='0.18'/%3E%3C/svg%3E\"), linear-gradient(165deg, #4a3418 0%, #3a2812 100%)",
}

type CardPos = { x: number; y: number }
type Sized = { w: number; h: number }

const CONCEPT: Sized = { w: 270, h: 150 }
const PROJECT: Sized = { w: 230, h: 120 }

/** A brass tack pinning a card to the cork. */
const Tack = () => (
  <span aria-hidden className="absolute -top-2 left-1/2 z-10 h-4 w-4 -translate-x-1/2 rounded-full border border-[#7a5a30] shadow-[0_3px_5px_rgba(0,0,0,0.55)]" style={{ background: 'radial-gradient(circle at 35% 30%, #f0d49a, #b08a4a 55%, #6b4d26)' }} />
)

/**
 * The Detective Board — the thesis card on the left, your project cards on the
 * right, red string sagging between them. Drag any card; the strings follow
 * frame-by-frame, recomputed as cubic beziers with gravity in the slack.
 */
export const Corkboard = ({ weave, sample }: { weave: WeaveOutput; sample?: boolean }) => {
  // Initial pinning: concept top-left, projects fanned down the right side.
  const initial = useMemo(() => {
    const pos: Record<string, CardPos> = { concept: { x: 28, y: 60 } }
    weave.applicable_projects.forEach((p, i) => {
      pos[`proj-${i}`] = { x: 420 + (i % 2) * 30, y: 36 + i * 150 }
    })
    return pos
  }, [weave])
  const [pos, setPos] = useState(initial)

  const move = (id: string, dx: number, dy: number) => setPos((prev) => ({ ...prev, [id]: { x: (prev[id]?.x ?? 0) + dx, y: (prev[id]?.y ?? 0) + dy } }))

  /** Red string from the concept's right edge to each project's left edge, with sag. */
  const strings = weave.applicable_projects.map((_, i) => {
    const a = pos.concept ?? { x: 0, y: 0 }
    const b = pos[`proj-${i}`] ?? { x: 0, y: 0 }
    const x1 = a.x + CONCEPT.w - 8
    const y1 = a.y + 18
    const x2 = b.x + 8
    const y2 = b.y + 14
    const sag = 36 + Math.abs(x2 - x1) * 0.08
    return `M ${x1} ${y1} C ${x1 + (x2 - x1) * 0.3} ${Math.max(y1, y2) + sag}, ${x1 + (x2 - x1) * 0.7} ${Math.max(y1, y2) + sag}, ${x2} ${y2}`
  })

  return (
    <div className="relative min-h-[460px] overflow-hidden rounded-2xl border-[6px] border-[#5a4226] shadow-[inset_0_4px_24px_rgba(0,0,0,0.5),0_14px_44px_rgba(8,4,0,0.5)]" style={CORK_BG}>
      {sample && <span className="absolute right-3 top-2 z-20 rotate-2 rounded-sm bg-[#ece0c4] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#5a4630] shadow">sample weave</span>}

      {/* The red string layer */}
      <svg className="pointer-events-none absolute inset-0 z-[5] h-full w-full">
        {strings.map((d, i) => (
          <g key={i}>
            <path d={d} fill="none" stroke="#7a1f14" strokeWidth="3.5" opacity="0.4" transform="translate(1.5 2.5)" />
            <path d={d} fill="none" stroke="#b03a2e" strokeWidth="2.2" strokeLinecap="round" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.4))' }} />
          </g>
        ))}
      </svg>

      {/* Concept card */}
      <motion.div
        drag
        dragMomentum={false}
        onDrag={(_, info) => move('concept', info.delta.x, info.delta.y)}
        whileDrag={{ scale: 1.03, zIndex: 30 }}
        className="absolute z-10 -rotate-1 cursor-grab rounded-sm bg-[#f3ead9] p-4 text-[#2a1c10] shadow-[0_10px_28px_rgba(0,0,0,0.5)] active:cursor-grabbing"
        style={{ left: pos.concept?.x, top: pos.concept?.y, width: CONCEPT.w, minHeight: CONCEPT.h }}
      >
        <Tack />
        <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#8a3a2e]">The idea</p>
        <p className="mt-1.5 font-display text-[13px] leading-snug">{weave.core_thesis}</p>
        <p className="mt-2 truncate text-[9px] italic text-[#5a4630]/70">{weave.source}</p>
      </motion.div>

      {/* Project cards */}
      {weave.applicable_projects.map((p, i) => {
        const steps = weave.direct_implementation_steps.filter((s) => s.project === p.project)
        return (
          <motion.div
            key={i}
            drag
            dragMomentum={false}
            onDrag={(_, info) => move(`proj-${i}`, info.delta.x, info.delta.y)}
            whileDrag={{ scale: 1.03, zIndex: 30 }}
            className={cn('absolute z-10 cursor-grab rounded-sm bg-[#ece0c4] p-3.5 text-[#2a1c10] shadow-[0_10px_28px_rgba(0,0,0,0.5)] active:cursor-grabbing', i % 2 ? 'rotate-1' : '-rotate-[0.6deg]')}
            style={{ left: pos[`proj-${i}`]?.x, top: pos[`proj-${i}`]?.y, width: PROJECT.w, minHeight: PROJECT.h }}
          >
            <Tack />
            <p className="font-display text-[13px] font-bold leading-tight">{p.project}</p>
            <p className="mt-1 text-[10px] italic leading-snug text-[#5a4630]">{p.relevance}</p>
            {steps.length > 0 && (
              <ul className="mt-2 space-y-1 border-t border-[#2a1c10]/15 pt-1.5">
                {steps.map((s, j) => (
                  <li key={j} className="flex gap-1 text-[9.5px] leading-snug">
                    <span className="text-[#8a3a2e]">▸</span>
                    {s.step}
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )
      })}

      {weave.applicable_projects.length === 0 && (
        <p className="absolute inset-x-0 top-1/2 px-10 text-center text-sm italic text-[#e8dcc0]/70">The Alchemist read it and shrugged — this one doesn’t map to any of your projects. Refreshing honesty, isn’t it?</p>
      )}
    </div>
  )
}
