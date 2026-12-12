'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Megaphone } from 'lucide-react'
import { useScopeRecords, type ToolDeskIconProps } from '@onlydesk/tool-ui-kit'

type WorkRow = { id: string; date: string; summary: string }

const SHARED_KEY = 'onlydesk:megaphone:shared'

/** Has this milestone been amplified yet? Tracked client-side until OAuth lands. */
export const useUnsharedMilestone = () => {
  const records = useScopeRecords('work_log')
  const [sharedIds, setSharedIds] = useState<string[]>([])
  useEffect(() => {
    try {
      setSharedIds(JSON.parse(localStorage.getItem(SHARED_KEY) ?? '[]') as string[])
    } catch {
      setSharedIds([])
    }
  }, [])

  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10)
  const latest = ((records.data ?? []) as unknown as WorkRow[]).find((r) => r.date >= weekAgo)
  const unshared = latest && !sharedIds.includes(latest.id) ? latest : null

  const markShared = (id: string) => {
    const next = [...sharedIds, id].slice(-50)
    setSharedIds(next)
    localStorage.setItem(SHARED_KEY, JSON.stringify(next))
  }
  return { unshared, markShared }
}

/**
 * Desk widget — when an unshared milestone is detected, the brass edge
 * breathes a slow amber glow: the megaphone clearing its throat.
 */
export const ToolDeskIcon = (_props: ToolDeskIconProps) => {
  const { unshared } = useUnsharedMilestone()

  return (
    <div className="relative flex h-full flex-col">
      {/* The breathing brass edge — only while something shippable goes unsaid */}
      {unshared && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -inset-x-3.5 -top-[13px] h-[2px] rounded-full"
          style={{ background: 'linear-gradient(90deg, transparent, hsl(var(--accent)), transparent)', boxShadow: '0 0 12px hsl(var(--accent) / 0.8)' }}
          animate={{ opacity: [0.15, 0.85, 0.15] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {unshared ? (
        <>
          <p className="engraved !text-[9px]">Unshared milestone</p>
          <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-ink/90">{unshared.summary}</p>
          <p className="mt-auto flex items-center gap-1.5 pt-2 text-[10px] italic text-ink-dim/70">
            <Megaphone size={10} className="text-accent" /> Double-click — the typewriter is loaded.
          </p>
        </>
      ) : (
        <p className="m-auto px-2 text-center text-[11px] italic text-ink-dim/60">Nothing unshared. Either you’re humble or you haven’t shipped. Fix one of those.</p>
      )}
    </div>
  )
}
