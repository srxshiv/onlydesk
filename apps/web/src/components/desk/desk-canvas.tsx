'use client'

import { useCallback, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Store } from 'lucide-react'
import type { ToolManifest } from '@onlydesk/shared-types'
import { GlassButton, GlassPanel } from '@/components/ui/glass'
import { Widget } from './widget'
import { CoffeeRing, type Stain } from './coffee-ring'
import { useDeskStore } from '@/lib/desk-store'
import { getSpace } from '@/lib/spaces'

/** A widget must brood in one spot this long to earn a coffee ring. */
const SIT_THRESHOLD_MS = 90_000
/** …or fate simply decides. */
const STAIN_CHANCE = 0.12
const STAIN_LIFETIME_MS = 5500

/**
 * The desk surface. Two layout behaviors:
 *  - grid: a bento auto-layout; drag one widget over another to swap slots.
 *  - freeform: absolute X/Y, overlap allowed, grab-to-raise — a messy desk.
 * Switching Focus Spaces crossfades the whole canvas. Widgets that sat too
 * long in one place leave a coffee ring behind when they finally move.
 */
export const DeskCanvas = ({ manifests }: { manifests: Map<string, ToolManifest> }) => {
  const { activeSpace, layoutMode, widgets, openOverlay } = useDeskStore()
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const space = getSpace(activeSpace)
  const list = widgets[activeSpace].filter((w) => manifests.has(w.toolId))

  // Coffee-ring bookkeeping: when did each widget last settle somewhere?
  const settledAt = useRef(new Map<string, number>())
  const mountedAt = useRef(Date.now())
  const stainId = useRef(0)
  const [stains, setStains] = useState<Stain[]>([])

  const onRelocated = useCallback((widgetId: string, prev: { x: number; y: number }) => {
    const since = settledAt.current.get(widgetId) ?? mountedAt.current
    const broodedLong = Date.now() - since > SIT_THRESHOLD_MS
    settledAt.current.set(widgetId, Date.now())
    if (!broodedLong && Math.random() > STAIN_CHANCE) return

    const stain: Stain = { id: ++stainId.current, x: prev.x, y: prev.y, rotate: Math.random() * 360, size: 44 + Math.random() * 22 }
    setStains((s) => [...s, stain])
    setTimeout(() => setStains((s) => s.filter((st) => st.id !== stain.id)), STAIN_LIFETIME_MS)
  }, [])

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activeSpace}
        initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
        transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
        className="flex min-h-[calc(100vh-180px)] flex-col"
      >
        <header className="mb-6 px-1">
          <h1 className="font-display text-2xl tracking-tight text-ink">{space.name}</h1>
          <p className="text-sm italic text-ink-dim">{space.tagline}</p>
        </header>

        {list.length === 0 ? (
          <EmptyDesk onOpenStore={() => openOverlay('store')} />
        ) : (
          <div
            ref={canvasRef}
            className={
              layoutMode === 'grid'
                ? 'relative grid flex-1 auto-rows-[10.5rem] grid-cols-1 content-start gap-4 sm:grid-cols-3 xl:grid-cols-4'
                : 'relative flex-1'
            }
          >
            {/* What the widgets were hiding */}
            <AnimatePresence>
              {stains.map((stain) => (
                <CoffeeRing key={stain.id} stain={stain} />
              ))}
            </AnimatePresence>

            <AnimatePresence>
              {list.map((w) => (
                <Widget key={w.id} widget={w} manifest={manifests.get(w.toolId)!} mode={layoutMode} space={activeSpace} canvasRef={canvasRef} onRelocated={onRelocated} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  )
}

const EmptyDesk = ({ onOpenStore }: { onOpenStore: () => void }) => (
  <div className="flex flex-1 items-center justify-center">
    <GlassPanel tone="base" radius="xl" className="pane-edge flex max-w-sm flex-col items-center gap-4 px-10 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line/10 bg-pane/[0.07] text-accent">
        <Store size={20} strokeWidth={1.6} />
      </span>
      <div className="space-y-1">
        <p className="font-display text-base text-ink">The wood is bare</p>
        <p className="text-xs leading-relaxed text-ink-dim">Beautiful, isn’t it? Gloriously useless, too. Install a tool before someone mistakes this for minimalism.</p>
      </div>
      <GlassButton variant="accent" onClick={onOpenStore}>
        Browse the App Store
      </GlassButton>
    </GlassPanel>
  </div>
)
