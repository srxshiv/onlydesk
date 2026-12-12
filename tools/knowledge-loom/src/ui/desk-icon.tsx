'use client'

import { useEffect, useState } from 'react'
import { Pin } from 'lucide-react'
import { type ToolDeskIconProps } from '@onlydesk/tool-ui-kit'
import type { WeaveOutput } from '../handlers/weave'

/** Desk widget — the last pinned thesis, or an invitation to feed the board. */
export const ToolDeskIcon = (_props: ToolDeskIconProps) => {
  const [last, setLast] = useState<WeaveOutput | null>(null)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('onlydesk:loom:last-weave')
      if (saved) setLast(JSON.parse(saved) as WeaveOutput)
    } catch {
      setLast(null)
    }
  }, [])

  return (
    <div className="flex h-full flex-col">
      {last ? (
        <>
          <p className="engraved !text-[9px] flex items-center gap-1">
            <Pin size={9} className="text-accent" /> Last pinned
          </p>
          <p className="mt-1 line-clamp-3 text-xs italic leading-relaxed text-ink/90">“{last.core_thesis}”</p>
          <p className="mt-auto pt-1.5 text-[10px] text-ink-dim/70">
            strung to {last.applicable_projects.length} project{last.applicable_projects.length === 1 ? '' : 's'} · double-click for the board
          </p>
        </>
      ) : (
        <p className="m-auto px-2 text-center text-[11px] italic text-ink-dim/60">An empty corkboard and so much string. Feed it an article.</p>
      )}
    </div>
  )
}
