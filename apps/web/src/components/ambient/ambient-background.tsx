'use client'

import { motion, useTransform } from 'framer-motion'
import { FOCUS_SPACES, type SpaceId } from '@/lib/spaces'
import { usePointerSpring } from '@/lib/use-pointer'

/**
 * The desk itself — layered wood with plank striations and grain, a vignette,
 * and pools of light. Three optical systems live here:
 *
 *  1. Wood-grain parallax: striation + grain layers drift a few px against the
 *     pointer (spring-smoothed motion values → pure transforms). Dragging a
 *     widget moves the pointer, so the desk subtly answers every drag.
 *  2. Lamp light: per-space amber pools, crossfaded by Focus Space — and gated
 *     by the lamp. Off, they die with a filament-fade delay.
 *  3. Moonlight: a cool layer that only exists while the lamp sleeps.
 *
 * Everything animates via transform/opacity only.
 */
export const AmbientBackground = ({ activeSpace, lampOn }: { activeSpace: SpaceId; lampOn: boolean }) => {
  const pointer = usePointerSpring(50, 18)
  // Microscopic, opposing drifts read as physical depth, not movement.
  const strieX = useTransform(pointer.x, (v) => v * -10)
  const strieY = useTransform(pointer.y, (v) => v * -6)
  const grainX = useTransform(pointer.x, (v) => v * 6)
  const grainY = useTransform(pointer.y, (v) => v * 4)

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Wood plane (colors transition via CSS vars) */}
      <div
        className="absolute inset-0 transition-[background] duration-1000"
        style={{ background: 'linear-gradient(178deg, var(--wood-hi) 0%, var(--wood-mid) 34%, var(--wood-deep) 100%)' }}
      />

      {/* Plank striations — parallax layer 1 (oversized so edges never show) */}
      <motion.div
        className="absolute -inset-4 opacity-60 will-change-transform"
        style={{
          x: strieX,
          y: strieY,
          backgroundImage:
            'repeating-linear-gradient(91deg, rgba(0,0,0,0.20) 0 1px, transparent 1px 9px), repeating-linear-gradient(89.5deg, rgba(255,202,130,0.045) 0 2px, transparent 2px 14px), repeating-linear-gradient(90.5deg, rgba(0,0,0,0.10) 0 3px, transparent 3px 41px)',
        }}
      />

      {/* Lamp pools, per space, crossfaded — and answering the lamp switch.
          Powering off keeps a 0.18s filament linger before the ~1.1s die-down. */}
      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={{ opacity: lampOn ? 1 : 0 }}
        transition={lampOn ? { duration: 0.5, ease: 'easeOut' } : { duration: 1.1, delay: 0.18, ease: [0.4, 0, 0.6, 1] }}
      >
        {FOCUS_SPACES.map((space) => (
          <motion.div
            key={space.id}
            className="absolute inset-0"
            initial={false}
            animate={{ opacity: space.id === activeSpace ? 1 : 0 }}
            transition={{ duration: 1.4, ease: [0.32, 0.72, 0, 1] }}
          >
            <motion.div
              className="absolute -left-[20%] -top-[30%] h-[80vmax] w-[80vmax] rounded-full will-change-transform"
              style={{ background: `radial-gradient(circle, ${space.glows[0]} 0%, transparent 60%)` }}
              animate={{ x: [0, 60, -30, 0], y: [0, 40, 80, 0] }}
              transition={{ duration: 38, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
              className="absolute -bottom-[35%] -right-[15%] h-[70vmax] w-[70vmax] rounded-full will-change-transform"
              style={{ background: `radial-gradient(circle, ${space.glows[1]} 0%, transparent 62%)` }}
              animate={{ x: [0, -80, 40, 0], y: [0, -50, -20, 0] }}
              transition={{ duration: 46, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
              className="absolute left-[30%] top-[20%] h-[50vmax] w-[50vmax] rounded-full will-change-transform"
              style={{ background: `radial-gradient(circle, ${space.glows[2]} 0%, transparent 65%)` }}
              animate={{ x: [0, 120, -60, 0], y: [0, -80, 60, 0] }}
              transition={{ duration: 54, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Moonlight — only awake while the lamp sleeps. Cool, thin, from the window you imagine to the left. */}
      <motion.div className="absolute inset-0" initial={false} animate={{ opacity: lampOn ? 0 : 1 }} transition={{ duration: 1.6, delay: lampOn ? 0 : 0.5, ease: 'easeInOut' }}>
        <div className="absolute -left-[10%] -top-[20%] h-[70vmax] w-[70vmax] rounded-full" style={{ background: 'radial-gradient(circle, rgba(150,180,220,0.10) 0%, transparent 60%)' }} />
        <motion.div
          className="absolute left-[15%] top-[5%] h-[45vmax] w-[45vmax] rounded-full will-change-transform"
          style={{ background: 'radial-gradient(circle, rgba(170,200,235,0.07) 0%, transparent 65%)' }}
          animate={{ x: [0, 40, -20, 0], y: [0, 30, 10, 0] }}
          transition={{ duration: 60, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* The room is darker without the lamp */}
        <div className="absolute inset-0 bg-[#050302]/45" />
      </motion.div>

      {/* Grain — parallax layer 2, counter-drifting */}
      <motion.div
        className="absolute -inset-2 opacity-[0.16] mix-blend-overlay will-change-transform"
        style={{
          x: grainX,
          y: grainY,
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.4\'/%3E%3C/svg%3E")',
        }}
      />

      {/* Vignette — the room is dark beyond the light */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 90% 70% at 50% 32%, transparent 42%, rgba(6,3,0,0.6) 100%)' }} />
    </div>
  )
}
