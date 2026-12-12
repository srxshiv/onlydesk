'use client'

import { useEffect, useState } from 'react'
import { Link2, Loader2, Scroll } from 'lucide-react'
import { asApiError, GlassButton, GlassInput, GlassTextarea, useInvocation, useInvokeAction, type ToolWorkspaceProps } from '@onlydesk/tool-ui-kit'
import type { WeaveOutput } from '../handlers/weave'
import { Corkboard } from './corkboard'

const LAST_WEAVE_KEY = 'onlydesk:loom:last-weave'

/** A built-in sample so the board is never bare on first open. */
const SAMPLE_WEAVE: WeaveOutput = {
  source: 'sample — “Advanced Postgres Indexing Patterns”',
  core_thesis: 'Most slow queries aren’t missing an index — they’re missing the RIGHT index: partial, covering, or expression indexes tuned to the actual predicate.',
  applicable_projects: [
    { project: 'AI Dashboard Engine', relevance: 'Your invocation history queries filter on user_id + status — a partial covering index removes the seq scan.' },
    { project: 'onlydesk', relevance: 'Context-store list endpoints always order by created_at DESC per user — a composite index matches that exact shape.' },
  ],
  direct_implementation_steps: [
    { project: 'AI Dashboard Engine', step: "CREATE INDEX … ON invocations(user_id, started_at DESC) WHERE status IN ('pending','running')" },
    { project: 'AI Dashboard Engine', step: 'Use EXPLAIN ANALYZE on the dashboard’s slowest three queries; verify Index Only Scan.' },
    { project: 'onlydesk', step: 'Add composite (user_id, created_at DESC) to ctx_work_log — mirrors the list endpoint’s ORDER BY.' },
  ],
  engine: 'gemini-2.5-pro',
}

/**
 * Knowledge Loom workspace — paste an article or drop a URL, the Alchemist
 * distills it, and the corkboard pins the idea to your actual projects with
 * red string. Drag the cards; the string follows.
 */
export const ToolWorkspace = (_props: ToolWorkspaceProps) => {
  const invoke = useInvokeAction()
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [invocationId, setInvocationId] = useState<string | null>(null)
  const [weaveResult, setWeaveResult] = useState<WeaveOutput | null>(null)
  const [error, setError] = useState<string | null>(null)
  const invocation = useInvocation(invocationId)
  const running = invocation.data?.status === 'pending' || invocation.data?.status === 'running'

  // Restore the last weave; fall back to the sample so the board always lives.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_WEAVE_KEY)
      if (saved) setWeaveResult(JSON.parse(saved) as WeaveOutput)
    } catch {
      /* sample it is */
    }
  }, [])

  useEffect(() => {
    if (invocation.data?.status === 'succeeded' && invocation.data.output) {
      const out = invocation.data.output as unknown as WeaveOutput
      setWeaveResult(out)
      localStorage.setItem(LAST_WEAVE_KEY, JSON.stringify(out))
      setInvocationId(null)
    }
  }, [invocation.data])

  const run = async () => {
    setError(null)
    if (!url.trim() && !text.trim()) {
      setError('Give the Loom a URL or paste the article.')
      return
    }
    try {
      const inv = await invoke.mutateAsync({ toolId: 'knowledge-loom', actionId: 'weave', input: { url: url.trim(), text: text.trim() } })
      setInvocationId(inv.id)
    } catch (e) {
      setError(asApiError(e).message)
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-5">
      {/* Input bench */}
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Link2 size={13} className="shrink-0 text-accent/70" />
            <GlassInput value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… (the Loom will scrape it)" />
          </div>
          <GlassTextarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="…or paste the article text here" />
        </div>
        <GlassButton variant="accent" className="self-start" onClick={run} disabled={running || invoke.isPending}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <Scroll size={14} />}
          {running ? 'Weaving…' : 'Weave it'}
        </GlassButton>
      </div>

      {(error || invocation.data?.status === 'failed') && <p className="rounded-lg border border-clay/25 bg-clay/10 px-3 py-2 text-xs text-clay-soft">{error ?? invocation.data?.error}</p>}
      {running && (
        <div className="space-y-1 px-1">
          {(invocation.data?.progress ?? []).map((p, i) => (
            <p key={i} className="text-[11px] text-ink-dim/70">⌖ {p.message}</p>
          ))}
        </div>
      )}

      <Corkboard weave={weaveResult ?? SAMPLE_WEAVE} sample={!weaveResult} />
    </div>
  )
}
