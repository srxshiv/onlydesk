'use client'

import { useEffect } from 'react'
import { motionValue, useSpring, type MotionValue } from 'framer-motion'

/**
 * Global pointer position as shared MotionValues — ONE window listener, zero
 * React re-renders. Consumers map these through useTransform straight onto
 * transforms (GPU-only); nothing re-renders on mouse move.
 *
 * Values are normalized to the viewport: -0.5 … 0.5 on both axes (0 = center),
 * plus raw px values for the specular glow.
 */
const pointerX = motionValue(0)
const pointerY = motionValue(0)
const pointerPxX = motionValue(-1000) // parked off-screen until first move
const pointerPxY = motionValue(-1000)

let listening = false
const startListening = () => {
  if (listening || typeof window === 'undefined') return
  // Respect reduced-motion: the desk stays still, the flashlight stays home.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (!window.matchMedia('(pointer: fine)').matches) return
  listening = true
  window.addEventListener(
    'pointermove',
    (e) => {
      pointerX.set(e.clientX / window.innerWidth - 0.5)
      pointerY.set(e.clientY / window.innerHeight - 0.5)
      pointerPxX.set(e.clientX)
      pointerPxY.set(e.clientY)
    },
    { passive: true },
  )
}

/** Normalized (-0.5…0.5) pointer motion values. */
export const usePointer = (): { x: MotionValue<number>; y: MotionValue<number> } => {
  useEffect(startListening, [])
  return { x: pointerX, y: pointerY }
}

/** Raw pixel pointer motion values (for the specular glow). */
export const usePointerPx = (): { x: MotionValue<number>; y: MotionValue<number> } => {
  useEffect(startListening, [])
  return { x: pointerPxX, y: pointerPxY }
}

/** Spring-smoothed normalized pointer — for lazy, heavy parallax layers. */
export const usePointerSpring = (stiffness = 60, damping = 20): { x: MotionValue<number>; y: MotionValue<number> } => {
  useEffect(startListening, [])
  const x = useSpring(pointerX, { stiffness, damping })
  const y = useSpring(pointerY, { stiffness, damping })
  return { x, y }
}
