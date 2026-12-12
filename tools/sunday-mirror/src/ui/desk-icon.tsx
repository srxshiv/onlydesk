'use client'

import { useEffect, useState } from 'react'
import { type ToolDeskIconProps } from '@onlydesk/tool-ui-kit'
import type { SynthesisOutput } from '../handlers/synthesize'
import { FoggyGlass } from './foggy-glass'

/** Desk widget — the headline hides under fog even here. Wipe to peek. */
export const ToolDeskIcon = ({ size }: ToolDeskIconProps) => {
  const [last, setLast] = useState<SynthesisOutput | null>(null)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('onlydesk:mirror:last')
      if (saved) setLast(JSON.parse(saved) as SynthesisOutput)
    } catch {
      setLast(null)
    }
  }, [])

  if (!last) return <p className="m-auto flex h-full items-center justify-center px-2 text-center text-[11px] italic text-ink-dim/60">No reflection yet. Sundays are for reckonings — double-click.</p>

  return (
    <div onPointerDownCapture={(e) => e.stopPropagation()} className="h-full">
      <FoggyGlass fogKey={last.weekOf}>
        <div className="flex h-full min-h-[88px] items-center justify-center bg-gradient-to-br from-[#16161c] to-[#141318] px-3 py-2" style={{ borderRadius: 'inherit' }}>
          <p className={size === 'sm' ? 'hidden' : 'text-center font-display text-[13px] leading-snug text-[#e8e6f0]'} style={{ textShadow: '0 1px 2px rgba(0,0,0,0.7)' }}>
            “{last.headline}”
          </p>
        </div>
      </FoggyGlass>
    </div>
  )
}
