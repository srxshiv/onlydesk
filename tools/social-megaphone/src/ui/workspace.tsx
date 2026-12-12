'use client'

import { useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion'
import { Camera, Check, Copy, Loader2, Megaphone } from 'lucide-react'
import { asApiError, cn, Chip, GlassButton, useInvocation, useInvokeAction, type ToolWorkspaceProps } from '@onlydesk/tool-ui-kit'
import type { DraftedPost, DraftPostsOutput } from '../handlers/megaphone'
import { useUnsharedMilestone } from './desk-icon'

/**
 * Social Megaphone workspace — a vintage typewriter on the wood. Drafts roll
 * out as cream paper sheets in the platen; the art-direction brief hangs off
 * each sheet like a paperclipped note. Publishing isn't a button: you PULL THE
 * BRASS LEVER across the carriage, like returning the platen.
 */
export const ToolWorkspace = (_props: ToolWorkspaceProps) => {
  const invoke = useInvokeAction()
  const { unshared, markShared } = useUnsharedMilestone()
  const [invocationId, setInvocationId] = useState<string | null>(null)
  const [sheet, setSheet] = useState(0)
  const [publishState, setPublishState] = useState<'idle' | 'publishing' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  const invocation = useInvocation(invocationId)

  const running = invocation.data?.status === 'pending' || invocation.data?.status === 'running'
  const output = invocation.data?.status === 'succeeded' ? (invocation.data.output as DraftPostsOutput | null) : null
  const failed = invocation.data?.status === 'failed'

  const draft = async () => {
    setError(null)
    setPublishState('idle')
    try {
      const inv = await invoke.mutateAsync({ toolId: 'social-megaphone', actionId: 'draft-posts', input: {} })
      setInvocationId(inv.id)
      setSheet(0)
    } catch (e) {
      setError(asApiError(e).message)
    }
  }

  const publish = async () => {
    if (!output) return
    setPublishState('publishing')
    try {
      const inv = await invoke.mutateAsync({ toolId: 'social-megaphone', actionId: 'publish-drafts', input: { posts: output.posts as unknown as Record<string, unknown>[] } })
      if (inv.status === 'failed') throw new Error(inv.error ?? 'The lever jammed')
      if (unshared) markShared(unshared.id)
      setPublishState('done')
    } catch (e) {
      setError(asApiError(e).message)
      setPublishState('idle')
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-5">
      {/* The carriage top: milestone + draft trigger */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line/10 bg-pane/[0.04] px-4 py-3">
        <Megaphone size={15} className="shrink-0 text-accent" />
        <p className="min-w-0 flex-1 truncate text-xs italic text-ink-dim">{unshared ? `Loaded: “${unshared.summary.slice(0, 90)}…”` : 'Feeding the freshest work-log entry into the platen.'}</p>
        <GlassButton variant="accent" size="sm" onClick={draft} disabled={running || invoke.isPending}>
          {running ? <Loader2 size={13} className="animate-spin" /> : null}
          {running ? 'Typing…' : 'Pull a fresh sheet'}
        </GlassButton>
      </div>

      {(error || failed) && <p className="rounded-lg border border-clay/25 bg-clay/10 px-3 py-2 text-xs text-clay-soft">{error ?? invocation.data?.error}</p>}
      {running && (
        <div className="space-y-1 px-1">
          {(invocation.data?.progress ?? []).map((p, i) => (
            <p key={i} className="text-[11px] text-ink-dim/70">⌖ {p.message}</p>
          ))}
          <p className="text-[11px] italic text-ink-dim/50">clack… clack… clack-clack…</p>
        </div>
      )}

      {output && (
        <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
          {/* The paper sheets */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="mb-2 flex gap-1.5">
              {output.posts.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setSheet(i)}
                  className={cn(
                    'rounded-t-lg border border-b-0 px-3 py-1.5 text-[11px] font-medium transition-colors',
                    sheet === i ? 'border-line/[0.18] bg-[#f3ead9] text-[#2a1c10]' : 'border-line/[0.08] bg-pane/[0.04] text-ink-dim hover:text-ink',
                  )}
                >
                  {p.platform} {output.posts.slice(0, i + 1).filter((x) => x.platform === p.platform).length > 1 ? 'II' : ''}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={sheet} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} className="min-h-0 flex-1 overflow-y-auto">
                <PaperSheet post={output.posts[sheet]!} />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* The brass lever */}
          <div className="flex shrink-0 flex-col items-center justify-center gap-3 lg:w-56">
            <BrassLever disabled={publishState !== 'idle'} onPulled={publish} />
            {publishState === 'publishing' && <p className="text-[11px] italic text-ink-dim">the carriage returns…</p>}
            {publishState === 'done' && (
              <p className="flex items-center gap-1.5 text-xs text-moss-soft">
                <Check size={13} /> Queued. (OAuth pending — copy them out for now.)
              </p>
            )}
          </div>
        </div>
      )}

      {!output && !running && (
        <div className="flex flex-1 items-center justify-center">
          <p className="max-w-sm text-center text-sm italic text-ink-dim/60">A blank platen. Your achievements aren’t going to humble-brag about themselves.</p>
        </div>
      )}
    </div>
  )
}

/** Cream typewriter paper, mono-struck letters, art direction paperclipped below. */
const PaperSheet = ({ post }: { post: DraftedPost }) => {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(post.postText)
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="relative rounded-sm bg-[#f3ead9] px-8 py-7 text-[#2a1c10] shadow-[0_16px_50px_rgba(8,4,0,0.55)]">
        <div className="mb-3 flex items-center justify-between">
          <Chip className="border-[#2a1c10]/20 bg-transparent text-[#2a1c10]/60">{post.platform}</Chip>
          <button onClick={copy} className="flex items-center gap-1 text-[10px] text-[#2a1c10]/50 transition-colors hover:text-[#2a1c10]">
            {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? 'copied' : 'copy'}
          </button>
        </div>
        <p className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed" style={{ textShadow: '0 0.5px 0 rgba(42,28,16,0.25)' }}>
          {post.postText}
        </p>
      </div>
      {/* The art-direction note, paperclipped */}
      <div className="relative mx-4 -mt-1 rotate-[0.8deg] rounded-b-sm border-x border-b border-[#d8c9a8] bg-[#ece0c4] px-5 py-3 shadow-[0_10px_30px_rgba(8,4,0,0.4)]">
        <span className="absolute -top-2 left-6 h-4 w-2 rounded-sm border border-[#9aa0a6] bg-gradient-to-b from-[#cfd4da] to-[#9aa0a6]" aria-hidden />
        <p className="flex items-start gap-1.5 text-[11px] italic leading-relaxed text-[#5a4630]">
          <Camera size={11} className="mt-0.5 shrink-0" />
          {post.artDirection}
        </p>
      </div>
    </div>
  )
}

const TRACK = 180

/**
 * The Brass Lever — publishing requires a physical pull. Drag the knob across
 * the track; release past 85% and it fires, then springs home. Anything less
 * slides back unfired — half-hearted pulls publish nothing.
 */
const BrassLever = ({ onPulled, disabled }: { onPulled: () => void; disabled?: boolean }) => {
  const x = useMotionValue(0)
  const fill = useTransform(x, [0, TRACK], ['0%', '100%'])
  const tilt = useTransform(x, [0, TRACK], [-14, 14])

  return (
    <div className="flex flex-col items-center gap-2">
      <p className="engraved !text-[9px]">Pull to publish</p>
      <div className="relative h-12 rounded-full border border-line/[0.16] bg-[#1a100a] px-1.5 shadow-[inset_0_3px_10px_rgba(0,0,0,0.7)]" style={{ width: TRACK + 44 }}>
        {/* progress glow inside the track */}
        <motion.div className="absolute inset-y-1.5 left-1.5 rounded-full bg-accent/15" style={{ width: fill }} />
        <motion.button
          drag={disabled ? false : 'x'}
          dragConstraints={{ left: 0, right: TRACK }}
          dragElastic={0.04}
          dragMomentum={false}
          dragSnapToOrigin
          onDragEnd={() => {
            if (x.get() > TRACK * 0.85) onPulled()
          }}
          style={{ x, rotate: tilt }}
          whileDrag={{ scale: 1.06 }}
          aria-label="Pull the lever to publish"
          className={cn('relative top-1.5 flex h-9 w-9 cursor-grab items-center justify-center rounded-full border border-[#8a6a3a] shadow-[0_4px_14px_rgba(8,4,0,0.6)] active:cursor-grabbing', disabled && 'opacity-40')}
        >
          <span className="absolute inset-0 rounded-full bg-gradient-to-br from-[#e8c581] via-[#c9a35e] to-[#8a6a3a]" />
          <span className="relative h-2 w-2 rounded-full bg-[#5a3f1c] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]" />
        </motion.button>
      </div>
    </div>
  )
}
