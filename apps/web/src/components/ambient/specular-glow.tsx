'use client'

import { motion, useSpring } from 'framer-motion'
import { usePointerPx } from '@/lib/use-pointer'

/**
 * The cursor's pool of light — a soft specular highlight that trails the
 * pointer across the desk. A single fixed element moved purely by transform
 * (springs directly on motion values; no React re-renders, no paint storms).
 * soft-light blending makes wood, brass, and glass all catch it differently.
 */
export const SpecularGlow = () => {
  const { x, y } = usePointerPx()
  // A touch of lag makes it feel like light, not a hard cursor decal.
  const sx = useSpring(x, { stiffness: 320, damping: 38, mass: 0.6 })
  const sy = useSpring(y, { stiffness: 320, damping: 38, mass: 0.6 })

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[5] h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-soft-light will-change-transform"
      style={{
        x: sx,
        y: sy,
        marginLeft: -280,
        marginTop: -280,
        background: 'radial-gradient(circle, rgba(255,228,180,0.55) 0%, rgba(255,210,150,0.18) 32%, transparent 64%)',
      }}
    />
  )
}
