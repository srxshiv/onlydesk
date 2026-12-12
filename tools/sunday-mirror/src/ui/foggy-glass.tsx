'use client'

import { useCallback, useEffect, useRef, type ReactNode } from 'react'

/**
 * The foggy mirror. A canvas of frost sits over the content; dragging the
 * cursor across it wipes lanes clear (destination-out brush with a feathered
 * radial tip), exactly like a squeegee on bathroom glass. `fogKey` re-frosts.
 *
 * Canvas erasing is GPU-composited and touches nothing in React — zero
 * re-renders per wipe stroke.
 */
export const FoggyGlass = ({ children, fogKey }: { children: ReactNode; fogKey: string | number }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const wiping = useRef(false)
  const lastPoint = useRef<{ x: number; y: number } | null>(null)

  const frost = useCallback(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = parent.clientWidth * dpr
    canvas.height = parent.clientHeight * dpr
    const g = canvas.getContext('2d')
    if (!g) return
    g.scale(dpr, dpr)
    const w = parent.clientWidth
    const h = parent.clientHeight

    // Condensation: a cool grey-lavender film with cloudy variation.
    const base = g.createLinearGradient(0, 0, w, h)
    base.addColorStop(0, 'rgba(196, 200, 214, 0.96)')
    base.addColorStop(0.5, 'rgba(178, 180, 196, 0.94)')
    base.addColorStop(1, 'rgba(160, 158, 176, 0.96)')
    g.fillStyle = base
    g.fillRect(0, 0, w, h)
    // Cloud blotches
    for (let i = 0; i < 26; i++) {
      const x = ((i * 73) % 100) / 100 * w
      const y = ((i * 37) % 100) / 100 * h
      const r = 30 + ((i * 13) % 50)
      const blotch = g.createRadialGradient(x, y, 0, x, y, r)
      blotch.addColorStop(0, 'rgba(225, 228, 238, 0.10)')
      blotch.addColorStop(1, 'rgba(225, 228, 238, 0)')
      g.fillStyle = blotch
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }, [])

  // (Re)frost on mount, on resize, and whenever fogKey changes.
  useEffect(() => {
    frost()
    const parent = canvasRef.current?.parentElement
    if (!parent) return
    const ro = new ResizeObserver(frost)
    ro.observe(parent)
    return () => ro.disconnect()
  }, [frost, fogKey])

  const wipeAt = (x: number, y: number) => {
    const canvas = canvasRef.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    const r = 30
    g.globalCompositeOperation = 'destination-out'
    // Stroke continuity: stamp along the segment from the last point.
    const from = lastPoint.current ?? { x, y }
    const dist = Math.hypot(x - from.x, y - from.y)
    const steps = Math.max(1, Math.ceil(dist / 8))
    for (let i = 0; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps
      const py = from.y + ((y - from.y) * i) / steps
      const tip = g.createRadialGradient(px, py, 0, px, py, r)
      tip.addColorStop(0, 'rgba(0,0,0,1)')
      tip.addColorStop(0.7, 'rgba(0,0,0,0.85)')
      tip.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = tip
      g.beginPath()
      g.arc(px, py, r, 0, Math.PI * 2)
      g.fill()
    }
    g.globalCompositeOperation = 'source-over'
    lastPoint.current = { x, y }
  }

  const pointFrom = (e: React.PointerEvent): { x: number; y: number } => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {children}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => {
          wiping.current = true
          lastPoint.current = null
          ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
          const p = pointFrom(e)
          wipeAt(p.x, p.y)
        }}
        onPointerMove={(e) => {
          if (!wiping.current) return
          const p = pointFrom(e)
          wipeAt(p.x, p.y)
        }}
        onPointerUp={() => {
          wiping.current = false
          lastPoint.current = null
        }}
        aria-label="Wipe the fog to read the synthesis"
      />
    </div>
  )
}
