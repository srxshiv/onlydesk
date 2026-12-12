'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Clock, Mail } from 'lucide-react'
import { Chip, cn } from '@onlydesk/tool-ui-kit'
import type { RelationshipEntry } from '@onlydesk/shared-types'

export const daysSilent = (r: RelationshipEntry): number => Math.floor((Date.now() - new Date(r.lastContact).getTime()) / 86_400_000)
export const isDecayed = (r: RelationshipEntry): boolean => daysSilent(r) >= r.decayDays

/**
 * The Rolodex — contacts on a brass-spined rotary cylinder. The mouse wheel
 * spins it; every card that flips past the spine emits a CLICK (a visual tick
 * on the spine plus a 1-frame jolt). Cards fan above and below the active one
 * with rotateX + depth, like paper on a real drum.
 */
export const Rolodex = ({ contacts, onSelect }: { contacts: RelationshipEntry[]; onSelect: (c: RelationshipEntry) => void }) => {
  const [idx, setIdx] = useState(0)
  const [tick, setTick] = useState(0)
  const wheelAcc = useRef(0)

  // Keep index sane when the deck changes.
  useEffect(() => {
    if (idx >= contacts.length) setIdx(Math.max(0, contacts.length - 1))
  }, [contacts.length, idx])

  const spin = (dir: 1 | -1) => {
    setIdx((v) => {
      const next = Math.min(contacts.length - 1, Math.max(0, v + dir))
      if (next !== v) setTick((t) => t + 1) // the click
      return next
    })
  }

  const onWheel = (e: React.WheelEvent) => {
    wheelAcc.current += e.deltaY
    // every ~90px of wheel = one card flip; fast scrolls rattle off rapid clicks
    while (Math.abs(wheelAcc.current) >= 90) {
      spin(wheelAcc.current > 0 ? 1 : -1)
      wheelAcc.current += wheelAcc.current > 0 ? -90 : 90
    }
  }

  return (
    <div className="relative flex h-full min-h-[360px] flex-col items-center justify-center overflow-hidden" onWheel={onWheel} style={{ perspective: 1100 }}>
      {/* The cards on the drum */}
      {contacts.map((c, i) => {
        const offset = i - idx
        if (Math.abs(offset) > 3) return null
        return (
          <motion.button
            key={c.id}
            onClick={() => (offset === 0 ? onSelect(c) : spin(offset > 0 ? 1 : -1))}
            initial={false}
            animate={{
              rotateX: offset * -38,
              y: offset * 64,
              z: -Math.abs(offset) * 110,
              opacity: 1 - Math.abs(offset) * 0.28,
              scale: 1 - Math.abs(offset) * 0.05,
            }}
            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
            style={{ transformStyle: 'preserve-3d', zIndex: 10 - Math.abs(offset) }}
            className={cn('absolute w-[min(330px,86%)] cursor-pointer text-left', offset !== 0 && 'pointer-events-auto')}
            aria-label={`Contact card: ${c.name}`}
          >
            <ContactCard contact={c} active={offset === 0} />
          </motion.button>
        )
      })}

      {/* The brass spine — the axle the drum spins on; ticks flash on every click */}
      <div className="pointer-events-none absolute bottom-7 left-1/2 z-20 h-3 w-[min(380px,92%)] -translate-x-1/2 rounded-full border border-[#8a6a3a]/70 bg-gradient-to-b from-[#caa45e] via-[#9c7440] to-[#6b4d26] shadow-[0_4px_18px_rgba(8,4,0,0.6)]">
        <motion.span key={tick} className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 rounded-full bg-[#ffe9c4]/70" initial={{ opacity: 0.9, scaleX: 1.3 }} animate={{ opacity: 0, scaleX: 0.6 }} transition={{ duration: 0.22 }} aria-hidden />
        {/* knurled axle ends */}
        <span className="absolute -left-3 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border border-[#8a6a3a] bg-gradient-to-br from-[#e8c581] to-[#8a6a3a]" />
        <span className="absolute -right-3 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border border-[#8a6a3a] bg-gradient-to-br from-[#e8c581] to-[#8a6a3a]" />
      </div>

      <p className="absolute bottom-1 text-[10px] italic text-ink-dim/50">scroll to spin · {contacts.length ? `${idx + 1} / ${contacts.length}` : ''}</p>
    </div>
  )
}

export const ContactCard = ({ contact, active }: { contact: RelationshipEntry; active?: boolean }) => {
  const silent = daysSilent(contact)
  const decayed = isDecayed(contact)
  const decayPct = Math.min(100, Math.round((silent / contact.decayDays) * 100))
  const last = contact.interactions[contact.interactions.length - 1]

  return (
    <div
      className={cn(
        'pane-edge relative rounded-xl border bg-[#241709]/90 px-4 pb-3 pt-3 backdrop-blur-xl',
        active ? 'border-line/[0.2] shadow-[0_18px_50px_rgba(8,4,0,0.65)]' : 'border-line/[0.1]',
        decayed && active && 'border-clay/40',
      )}
    >
      {/* punch holes where the card rides the axle */}
      <span className="absolute -bottom-1 left-8 h-2.5 w-5 rounded-t-full bg-[#0c0602]" aria-hidden />
      <span className="absolute -bottom-1 right-8 h-2.5 w-5 rounded-t-full bg-[#0c0602]" aria-hidden />

      <div className="flex items-baseline justify-between gap-2">
        <h4 className="truncate font-display text-base text-ink">{contact.name}</h4>
        <span className={cn('flex shrink-0 items-center gap-1 text-[10px] tabular-nums', decayed ? 'text-clay-soft' : 'text-ink-dim/70')}>
          <Clock size={10} /> {silent}d / {contact.decayDays}d
        </span>
      </div>

      {/* decay meter */}
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-pane/[0.08]">
        <div className={cn('h-full rounded-full transition-[width]', decayed ? 'bg-clay' : 'bg-accent/70')} style={{ width: `${decayPct}%` }} />
      </div>

      {last && <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-ink-dim">{last.note}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {contact.tags.slice(0, 3).map((t) => (
          <Chip key={t}>{t}</Chip>
        ))}
        {contact.pingDraft && (
          <span className="ml-auto flex items-center gap-1 text-[10px] text-accent">
            <Mail size={10} /> ping drafted
          </span>
        )}
      </div>
    </div>
  )
}
