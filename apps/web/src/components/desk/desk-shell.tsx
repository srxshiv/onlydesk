'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useAnimationControls } from 'framer-motion'
import { AmbientBackground } from '@/components/ambient/ambient-background'
import { SpecularGlow } from '@/components/ambient/specular-glow'
import { DeskLamp } from '@/components/ambient/desk-lamp'
import { DeskCanvas } from '@/components/desk/desk-canvas'
import { Dock } from '@/components/dock/dock'
import { ContextDrawer } from '@/components/drawer/context-drawer'
import { AppStore } from '@/components/overlays/app-store'
import { CommandPalette } from '@/components/overlays/command-palette'
import { SettingsModal } from '@/components/overlays/settings-modal'
import { WorkspaceModal } from '@/components/workspaces/workspace-modal'
import { buildLayoutPayload, useDeskStore } from '@/lib/desk-store'
import { getSpace, spaceCssVars } from '@/lib/spaces'
import { useAvailableTools, useInstalledTools } from '@/hooks/use-tools'
import { api } from '@/lib/api'

/**
 * The desk — ambient lamp field, widget canvas, floating dock, and the three
 * overlays (App Store, Context Drawer, ⌘K palette). Client-only: layout state
 * is rehydrated from localStorage, so we gate the first paint on mount.
 */
export const DeskShell = () => {
  const { activeSpace, lampOn, overlay, openOverlay, closeOverlay, syncWithInstalled, applyServerLayouts } = useDeskStore()
  const clunk = useAnimationControls()
  const available = useAvailableTools()
  const installed = useInstalledTools()
  const [mounted, setMounted] = useState(false)
  const hydratedRef = useRef(false)
  const lastSavedRef = useRef('')

  useEffect(() => setMounted(true), [])

  // Keep the widget layer consistent with the backend install registry; on the
  // first load, cloud layouts win over whatever localStorage remembered.
  useEffect(() => {
    if (!installed.data) return
    if (!hydratedRef.current) {
      applyServerLayouts(installed.data.map((t) => ({ toolId: t.toolId, layout: t.layout })))
      hydratedRef.current = true
    }
    syncWithInstalled(installed.data.map((i) => i.toolId))
    // Baseline the save-skip cache so hydration itself doesn't echo a PATCH.
    lastSavedRef.current = JSON.stringify(buildLayoutPayload(useDeskStore.getState().widgets))
  }, [installed.data, syncWithInstalled, applyServerLayouts])

  // Debounced cloud sync: any drag/resize/swap/add settles into PATCH /tools/layouts.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null
    const unsubscribe = useDeskStore.subscribe((state, prev) => {
      if (!hydratedRef.current || state.widgets === prev.widgets) return
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        const payload = buildLayoutPayload(useDeskStore.getState().widgets)
        const json = JSON.stringify(payload)
        if (json === lastSavedRef.current || !Object.keys(payload).length) return
        lastSavedRef.current = json
        void api.tools.updateLayouts(payload)
      }, 1200)
    })
    return () => {
      unsubscribe()
      if (timer) clearTimeout(timer)
    }
  }, [])

  // Global ⌘K / Ctrl+K, and Escape to dismiss whatever overlay is up.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        useDeskStore.getState().overlay === 'palette' ? closeOverlay() : openOverlay('palette')
      } else if (e.key === 'Escape') {
        closeOverlay()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openOverlay, closeOverlay])

  // The drawer is heavy mahogany: when it lands on its rails, the whole desk
  // takes a 1px hit. Fired via a custom event so the drawer stays decoupled.
  useEffect(() => {
    const onClunk = () => void clunk.start({ x: [0, -1.5, 0.8, 0], transition: { duration: 0.16, ease: 'easeOut' } })
    window.addEventListener('onlydesk:clunk', onClunk)
    return () => window.removeEventListener('onlydesk:clunk', onClunk)
  }, [clunk])

  const manifests = useMemo(() => new Map((available.data ?? []).map((m) => [m.id, m])), [available.data])

  if (!mounted) return <div className="min-h-screen" />

  // The active space's palette cascades through CSS vars — wood, accent,
  // hairlines, buttons, everything re-tints together. data-lamp drives the
  // sleep-mode dimming rules in globals.css.
  return (
    <motion.div animate={clunk} data-lamp={lampOn ? 'on' : 'off'} style={spaceCssVars(getSpace(activeSpace)) as React.CSSProperties}>
      <AmbientBackground activeSpace={activeSpace} lampOn={lampOn} />
      <SpecularGlow />
      <DeskLamp />
      <main className="desk-dimmable mx-auto max-w-7xl px-5 pb-36 pt-10 sm:px-8">
        <DeskCanvas manifests={manifests} />
      </main>
      <Dock />
      <WorkspaceModal manifests={manifests} />
      <ContextDrawer open={overlay === 'drawer'} onClose={closeOverlay} />
      <AppStore open={overlay === 'store'} onClose={closeOverlay} />
      <CommandPalette open={overlay === 'palette'} onClose={closeOverlay} />
      <SettingsModal open={overlay === 'settings'} onClose={closeOverlay} />
    </motion.div>
  )
}
