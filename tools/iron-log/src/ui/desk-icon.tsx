'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useToolApi, unwrap, type ToolDeskIconProps } from '@onlydesk/tool-ui-kit'
import type { IronSession, OracleOutput } from '../handlers/iron'
import { IronOmniBar, KNURL_BG, RestTimer, useIronSessions } from './shared'

/** The Oracle consults history before you've typed a thing. */
const useOracle = () => {
  const api = useToolApi()
  return useQuery({
    queryKey: ['iron-log', 'oracle'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const inv = await unwrap(api.tools.invoke('iron-log', 'oracle', {}))
      return inv.status === 'succeeded' ? (inv.output as OracleOutput) : { suggestion: null, lastSessionDate: null, muscleGroups: [] }
    },
  })
}

/** Desk widget: this week's tonnage, the Oracle's whisper, the set bar, the rest ring. */
export const ToolDeskIcon = ({ size }: ToolDeskIconProps) => {
  const { sessions } = useIronSessions()
  const oracle = useOracle()
  const [resting, setResting] = useState(false)

  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10)
  const weekVolume = sessions.filter((s) => s.date >= weekAgo).reduce((v, s) => v + (s.payload?.volume ?? 0), 0)

  return (
    <div className="-mx-1 flex h-full min-h-0 flex-col rounded-lg px-1" style={KNURL_BG}>
      <div className="flex items-baseline justify-between px-1 pb-1.5">
        <span className="engraved !text-[9px]">This week</span>
        <span className="font-display text-lg tabular-nums text-ink">
          {weekVolume > 0 ? `${(weekVolume / 1000).toFixed(1)}t` : '—'}
          <span className="ml-1 text-[10px] text-ink-dim/70">moved</span>
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-1">
        {size === 'lg' && <RestTimer active={resting} onDone={() => setResting(false)} />}
        {sessions.length === 0 && !resting && <p className="py-1 text-center text-[10px] italic text-ink-dim/60">The bar is exactly as heavy as your excuses. Log a set.</p>}
      </div>
      <div className="pt-1.5">
        <IronOmniBar compact oracle={oracle.data} onLogged={() => setResting(true)} />
      </div>
    </div>
  )
}

export { useOracle }
