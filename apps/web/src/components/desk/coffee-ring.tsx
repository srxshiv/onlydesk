'use client'

import { motion } from 'framer-motion'

export type Stain = { id: number; x: number; y: number; rotate: number; size: number }

/**
 * The coffee ring — an easter egg. When a widget that sat in one spot for a
 * long while finally moves (or fate rolls a 12%), it leaves a faint cup stain
 * on the wood underneath, which dries away after a few seconds.
 *
 * Two offset arcs + a smudge read as a real ring; multiply blending sinks it
 * into the grain instead of floating on top.
 */
export const CoffeeRing = ({ stain }: { stain: Stain }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.92 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, transition: { duration: 1.4 } }}
    transition={{ duration: 0.5 }}
    className="pointer-events-none absolute z-0 mix-blend-multiply"
    style={{ left: stain.x - stain.size / 2, top: stain.y - stain.size / 2, width: stain.size, height: stain.size, rotate: `${stain.rotate}deg` }}
    aria-hidden
  >
    {/* main ring */}
    <div
      className="absolute inset-0 rounded-full"
      style={{ border: '5px solid rgba(82,42,14,0.42)', filter: 'blur(0.6px)', maskImage: 'conic-gradient(from 40deg, black 0deg, black 290deg, transparent 310deg, black 340deg)', WebkitMaskImage: 'conic-gradient(from 40deg, black 0deg, black 290deg, transparent 310deg, black 340deg)' }}
    />
    {/* the double-set ring where the cup was put down twice */}
    <div className="absolute inset-1 rounded-full" style={{ border: '2px solid rgba(82,42,14,0.22)', filter: 'blur(0.8px)' }} />
    {/* drip smudge */}
    <div className="absolute -bottom-0.5 left-[58%] h-2.5 w-4 rounded-full" style={{ background: 'rgba(82,42,14,0.18)', filter: 'blur(2px)' }} />
  </motion.div>
)
