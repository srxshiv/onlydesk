'use client'

import { useEffect, useState } from 'react'
import { Droplets, Loader2, RefreshCcw } from 'lucide-react'
import { asApiError, Chip, cn, GlassButton, useInvocation, useInvokeAction, type ToolWorkspaceProps } from '@onlydesk/tool-ui-kit'
import type { SynthesisOutput } from '../handlers/synthesize'
import { FoggyGlass } from './foggy-glass'

const LAST_KEY = 'onlydesk:mirror:last'

/**
 * Sunday Mirror workspace — run the synthesis, then earn it: the verdict sits
 * behind real condensation and you squeegee it clear with the cursor. Re-fog
 * any time; the coach's words don't soften on a second read.
 */
export const ToolWorkspace = (_props: ToolWorkspaceProps) => {
  const invoke = useInvokeAction()
  const [invocationId, setInvocationId] = useState<string | null>(null)
  const [synthesis, setSynthesis] = useState<SynthesisOutput | null>(null)
  const [fogKey, setFogKey] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const invocation = useInvocation(invocationId)
  const running = invocation.data?.status === 'pending' || invocation.data?.status === 'running'

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_KEY)
      if (saved) setSynthesis(JSON.parse(saved) as SynthesisOutput)
    } catch {
      /* fresh mirror */
    }
  }, [])

  useEffect(() => {
    if (invocation.data?.status === 'succeeded' && invocation.data.output) {
      const out = invocation.data.output as unknown as SynthesisOutput
      setSynthesis(out)
      localStorage.setItem(LAST_KEY, JSON.stringify(out))
      setInvocationId(null)
      setFogKey((k) => k + 1) // fresh verdict arrives fully fogged
    }
  }, [invocation.data])

  const run = async () => {
    setError(null)
    try {
      const inv = await invoke.mutateAsync({ toolId: 'sunday-mirror', actionId: 'synthesize', input: {} })
      setInvocationId(inv.id)
    } catch (e) {
      setError(asApiError(e).message)
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-5">
      <div className="flex flex-wrap items-center gap-3">
        <GlassButton variant="accent" onClick={run} disabled={running || invoke.isPending}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <Droplets size={14} />}
          {running ? 'The coach is reading…' : 'Run the weekly synthesis'}
        </GlassButton>
        {synthesis && (
          <GlassButton variant="ghost" size="sm" onClick={() => setFogKey((k) => k + 1)}>
            <RefreshCcw size={13} /> Re-fog
          </GlassButton>
        )}
        {synthesis && <Chip>week of {synthesis.weekOf}</Chip>}
        {synthesis && <Chip className={cn(synthesis.score < 45 && 'border-clay/40 text-clay-soft', synthesis.score >= 70 && 'border-moss/40 text-moss-soft')}>sustainability {synthesis.score}/100</Chip>}
      </div>

      {(error || invocation.data?.status === 'failed') && <p className="rounded-lg border border-clay/25 bg-clay/10 px-3 py-2 text-xs text-clay-soft">{error ?? invocation.data?.error}</p>}
      {running && (invocation.data?.progress ?? []).map((p, i) => <p key={i} className="px-1 text-[11px] text-ink-dim/70">⌖ {p.message}</p>)}

      {synthesis ? (
        <FoggyGlass fogKey={fogKey}>
          <MirrorContent synthesis={synthesis} />
        </FoggyGlass>
      ) : (
        !running && (
          <div className="flex flex-1 items-center justify-center">
            <p className="max-w-sm text-center text-sm italic text-ink-dim/60">The mirror is clean and merciful. Run the synthesis and it stops being either.</p>
          </div>
        )
      )}
      {synthesis && <p className="text-center text-[10px] italic text-ink-dim/50">drag across the glass to wipe the fog</p>}
    </div>
  )
}

/** The verdict, set in letterpress serif on dark mirror glass. */
const MirrorContent = ({ synthesis }: { synthesis: SynthesisOutput }) => (
  <div className="min-h-[380px] space-y-5 border border-line/[0.14] bg-gradient-to-br from-[#16161c] via-[#1b1a22] to-[#141318] px-8 py-7" style={{ borderRadius: 'inherit' }}>
    <p className="font-display text-2xl leading-snug text-[#e8e6f0]" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.7), 0 -0.5px 0 rgba(255,255,255,0.08)' }}>
      “{synthesis.headline}”
    </p>
    <div className="space-y-3">
      {synthesis.verdicts.map((v, i) => (
        <div key={i} className="flex gap-3">
          <span className="engraved mt-0.5 w-16 shrink-0 !text-[9px] text-[#9a96ae]">{v.area}</span>
          <p className="font-display text-[14px] leading-relaxed text-[#cfccdd]" style={{ textShadow: '0 1px 1px rgba(0,0,0,0.6)' }}>
            {v.observation}
          </p>
        </div>
      ))}
    </div>
    <div className="border-t border-[#3a3846]/60 pt-4">
      <p className="engraved mb-2 !text-[9px] text-[#9a96ae]">Orders for next week</p>
      <ul className="space-y-1.5">
        {synthesis.adjustments.map((a, i) => (
          <li key={i} className="flex gap-2 font-display text-[13px] text-[#cfccdd]" style={{ textShadow: '0 1px 1px rgba(0,0,0,0.6)' }}>
            <span className="text-[#7a7690]">{i + 1}.</span>
            {a}
          </li>
        ))}
      </ul>
    </div>
  </div>
)
