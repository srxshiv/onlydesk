'use client'

import { motion, useAnimationControls } from 'framer-motion'
import { useDeskStore } from '@/lib/desk-store'
import { ImagePlaceholder } from '@/components/ui/image-placeholder'

/**
 * The Desk Lamp — the room's light switch, sitting at the top-right edge of
 * the desk. Pull the chain: a physical yank (the chain stretches down, the
 * knob overshoots back) and the room answers — warm light dies with a
 * filament linger, or snaps awake with a tiny flicker.
 *
 * The shade/arm below are CSS stand-ins.
 * TODO(asset): replace the fixture with an isometric, high-res render of a
 * vintage brass desk lamp (transparent PNG, lit + unlit variants, ~480px),
 * art-directed to sit at this exact angle. See <ImagePlaceholder> below.
 */
export const DeskLamp = () => {
  const { lampOn, toggleLamp } = useDeskStore()
  const chain = useAnimationControls()

  const pull = async () => {
    // The yank: chain stretches 10px down, then springs back with overshoot.
    void chain.start({ y: [0, 11, -2, 0], transition: { duration: 0.42, times: [0, 0.4, 0.75, 1], ease: 'easeOut' } })
    toggleLamp()
  }

  return (
    <div className="pointer-events-none fixed right-8 top-0 z-30 hidden select-none sm:block" aria-hidden={false}>
      {/* Cord from the ceiling */}
      <div className="mx-auto h-10 w-px bg-gradient-to-b from-transparent via-[#3a2a18] to-[#4a3520]" />

      {/* The fixture */}
      <div className="relative">
        {/* TODO(asset): vintage brass lamp render replaces this CSS stand-in. */}
        <ImagePlaceholder description="Isometric vintage brass desk-lamp render (lit + unlit)" className="absolute -left-24 top-2 h-12 w-20 opacity-40" />

        {/* CSS shade — brass dome */}
        <motion.div
          animate={{ rotate: lampOn ? 0 : -2 }}
          transition={{ type: 'spring', stiffness: 200, damping: 12 }}
          className="relative mx-auto h-9 w-24 rounded-b-[3rem] rounded-t-xl border border-[#8a6a3a]/60 shadow-[0_6px_24px_rgba(8,4,0,0.5)]"
          style={{ background: 'linear-gradient(180deg, #6b4d26 0%, #9c7440 38%, #c9a35e 55%, #7a5930 100%)' }}
        >
          {/* Specular stripe on the brass */}
          <div className="absolute inset-x-3 top-1 h-1.5 rounded-full bg-[#ffe9c4]/35 blur-[1px]" />
          {/* The bulb lip */}
          <motion.div
            initial={false}
            animate={{ opacity: lampOn ? 1 : 0.12 }}
            transition={lampOn ? { duration: 0.18, times: [0, 0.4, 0.6, 1], ease: 'easeOut' } : { duration: 0.9, delay: 0.15 }}
            className="absolute inset-x-5 -bottom-0.5 h-2 rounded-full bg-[#ffd990] blur-[2px]"
          />
        </motion.div>

        {/* Volumetric light cone — three stacked blurred gradients (GPU: opacity only) */}
        <motion.div
          initial={false}
          animate={{ opacity: lampOn ? 1 : 0 }}
          transition={lampOn ? { duration: 0.3, ease: 'easeOut' } : { duration: 1.0, delay: 0.18, ease: 'easeIn' }}
          className="absolute left-1/2 top-8 -translate-x-1/2"
        >
          <div className="h-44 w-44 -translate-y-2 rounded-full" style={{ background: 'radial-gradient(circle at 50% 0%, rgba(255,196,110,0.34) 0%, transparent 68%)' }} />
          <div className="absolute left-1/2 top-0 h-72 w-80 -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(255,176,84,0.16) 0%, transparent 66%)' }} />
          <div className="absolute left-1/2 top-0 h-[28rem] w-[34rem] -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(255,160,70,0.07) 0%, transparent 70%)' }} />
        </motion.div>

        {/* The pull chain */}
        <motion.button
          animate={chain}
          onClick={pull}
          aria-label={lampOn ? 'Turn the lamp off' : 'Turn the lamp on'}
          title={lampOn ? 'Lights out' : 'Let there be light'}
          className="pointer-events-auto absolute -bottom-16 right-2 flex cursor-grab flex-col items-center active:cursor-grabbing"
        >
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="my-[1px] h-2 w-[3px] rounded-full bg-gradient-to-b from-[#caa45e] to-[#8a6a3a] shadow-[0_1px_2px_rgba(0,0,0,0.5)]" />
          ))}
          <span className="mt-0.5 h-3.5 w-3.5 rounded-full border border-[#8a6a3a] bg-gradient-to-br from-[#e8c581] to-[#9c7440] shadow-[0_2px_6px_rgba(8,4,0,0.6)]" />
        </motion.button>
      </div>
    </div>
  )
}
