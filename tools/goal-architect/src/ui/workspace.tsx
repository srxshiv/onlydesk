'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, DraftingCompass, Loader2, PencilRuler } from 'lucide-react'
import { asApiError, Chip, GlassButton, GlassInput, GlassTextarea, useCreateRecord, useInvocation, useInvokeAction, type ToolWorkspaceProps } from '@onlydesk/tool-ui-kit'
import type { BlueprintOutput, InterviewOutput } from '../handlers/architect'
import { clearPlan, cycleExpired, isoDatePlus, loadPlan, savePlan, type ActivePlan } from './plan-store'

/** Blueprint paper: architectural grid in the space's accent, on deep drafting blue-brown. */
export const BLUEPRINT_BG: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(hsl(var(--accent) / 0.07) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--accent) / 0.07) 1px, transparent 1px), linear-gradient(hsl(var(--accent) / 0.035) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--accent) / 0.035) 1px, transparent 1px)',
  backgroundSize: '80px 80px, 80px 80px, 16px 16px, 16px 16px',
}

type Flow =
  | { step: 'goal' }
  | { step: 'interview'; questions: string[]; answers: string[] }
  | { step: 'drafting' }
  | { step: 'plan'; blueprint: BlueprintOutput }
  | { step: 'retro'; plan: ActivePlan }

/**
 * Goal Architect workspace — a drafting table. State the goal, answer the
 * architect's questions, watch the blueprint draft, then Commit to Plan: every
 * task is injected into the todos store with real due dates, instantly
 * populating the Smart Todo matrix. Expired cycles demand a retrospective
 * before phase n+1 is drawn.
 */
export const ToolWorkspace = (_props: ToolWorkspaceProps) => {
  const invoke = useInvokeAction()
  const createTodo = useCreateRecord('todos')
  const createGoal = useCreateRecord('goals')
  const [goal, setGoal] = useState('')
  const [timeframe, setTimeframe] = useState(7)
  const [flow, setFlow] = useState<Flow>({ step: 'goal' })
  const [retroText, setRetroText] = useState('')
  const [invocationId, setInvocationId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [committed, setCommitted] = useState(false)
  const invocation = useInvocation(invocationId)
  const running = invocation.data?.status === 'pending' || invocation.data?.status === 'running'

  // Resume: an expired committed plan demands its retrospective.
  useEffect(() => {
    const plan = loadPlan()
    if (plan && cycleExpired(plan)) setFlow({ step: 'retro', plan })
  }, [])

  // Queued blueprint lands → show the plan.
  useEffect(() => {
    if (invocation.data?.status === 'succeeded' && invocation.data.output && invocationId) {
      setFlow({ step: 'plan', blueprint: invocation.data.output as unknown as BlueprintOutput })
      setInvocationId(null)
      setCommitted(false)
    }
    if (invocation.data?.status === 'failed') {
      setError(invocation.data.error)
      setFlow({ step: 'goal' })
      setInvocationId(null)
    }
  }, [invocation.data, invocationId])

  const startInterview = async () => {
    setError(null)
    if (!goal.trim()) return setError('State the goal. The grid is waiting.')
    try {
      const inv = await invoke.mutateAsync({ toolId: 'goal-architect', actionId: 'interview', input: { goal: goal.trim(), timeframeDays: timeframe } })
      if (inv.status === 'failed') return setError(inv.error)
      const out = inv.output as unknown as InterviewOutput
      setFlow({ step: 'interview', questions: out.questions, answers: out.questions.map(() => '') })
    } catch (e) {
      setError(asApiError(e).message)
    }
  }

  const draft = async (qa: { question: string; answer: string }[], retrospective?: string) => {
    setError(null)
    setFlow({ step: 'drafting' })
    try {
      const inv = await invoke.mutateAsync({
        toolId: 'goal-architect',
        actionId: 'blueprint',
        input: { goal: goal.trim(), timeframeDays: timeframe, qa: qa as unknown as Record<string, unknown>[], ...(retrospective ? { retrospective } : {}) },
      })
      setInvocationId(inv.id)
    } catch (e) {
      setError(asApiError(e).message)
      setFlow({ step: 'goal' })
    }
  }

  /** Commit to Plan — inject every day's tasks into the todos store. */
  const commit = async (bp: BlueprintOutput) => {
    setError(null)
    try {
      for (const day of bp.days) {
        for (const task of day.tasks) {
          await createTodo.mutateAsync({
            title: task.title,
            dueDate: isoDatePlus(day.day - 1),
            time: task.time,
            recurrence: 'none',
            recurrenceDays: [],
            tags: ['goal-architect', `phase:${bp.phaseTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`],
            completions: [],
            status: 'open',
          })
        }
      }
      await createGoal.mutateAsync({ title: bp.goal, description: `${bp.phaseTitle}: ${bp.rationale}`, targetDate: isoDatePlus(bp.timeframeDays - 1), status: 'active' })
      const prev = loadPlan()
      savePlan({ blueprint: bp, committedAt: isoDatePlus(0), endsOn: isoDatePlus(bp.timeframeDays - 1), phase: (prev?.phase ?? 0) + 1 })
      setCommitted(true)
    } catch (e) {
      setError(asApiError(e).message)
    }
  }

  return (
    <div className="h-full overflow-y-auto rounded-b-3xl p-5" style={BLUEPRINT_BG}>
      {/* Drafting-table corner marks */}
      <div className="pointer-events-none absolute left-4 top-4 h-4 w-4 border-l border-t border-accent/40" aria-hidden />
      <div className="pointer-events-none absolute bottom-4 right-4 h-4 w-4 border-b border-r border-accent/40" aria-hidden />

      {error && <p className="mb-3 rounded-lg border border-clay/25 bg-clay/10 px-3 py-2 text-xs text-clay-soft">{error}</p>}

      <AnimatePresence mode="wait">
        {flow.step === 'goal' && (
          <motion.div key="goal" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mx-auto max-w-lg space-y-4 pt-6">
            <p className="engraved flex items-center gap-1.5 text-accent">
              <DraftingCompass size={12} /> Commission
            </p>
            <GlassInput value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="The ultimate goal — “run a 10k”, “ship the side project”, “learn Rust”" />
            <div className="flex items-center gap-3">
              <span className="text-xs text-ink-dim">Cycle length</span>
              {[7, 14, 30].map((d) => (
                <button key={d} onClick={() => setTimeframe(d)} className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${timeframe === d ? 'border-accent/50 bg-accent/20 text-ink' : 'border-line/[0.12] text-ink-dim hover:text-ink'}`}>
                  {d} days
                </button>
              ))}
            </div>
            <GlassButton variant="accent" onClick={startInterview} disabled={invoke.isPending}>
              {invoke.isPending ? <Loader2 size={14} className="animate-spin" /> : <PencilRuler size={14} />}
              Begin the interview
            </GlassButton>
          </motion.div>
        )}

        {flow.step === 'interview' && (
          <motion.div key="interview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mx-auto max-w-lg space-y-4 pt-2">
            <p className="engraved text-accent">The architect asks</p>
            {flow.questions.map((q, i) => (
              <div key={i} className="space-y-1.5">
                <p className="font-display text-sm text-ink">{i + 1}. {q}</p>
                <GlassTextarea
                  rows={2}
                  value={flow.answers[i]}
                  onChange={(e) => setFlow({ ...flow, answers: flow.answers.map((a, j) => (j === i ? e.target.value : a)) })}
                />
              </div>
            ))}
            <GlassButton variant="accent" onClick={() => draft(flow.questions.map((q, i) => ({ question: q, answer: flow.answers[i] ?? '' })))} disabled={flow.answers.some((a) => !a.trim())}>
              Draft the blueprint
            </GlassButton>
          </motion.div>
        )}

        {(flow.step === 'drafting' || running) && flow.step !== 'plan' && flow.step !== 'retro' && flow.step !== 'goal' && flow.step !== 'interview' && (
          <motion.div key="drafting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 pt-16">
            <Loader2 size={20} className="animate-spin text-accent" />
            <p className="text-sm italic text-ink-dim">Pencil on vellum — the roadmap is being drawn…</p>
            {(invocation.data?.progress ?? []).map((p, i) => (
              <p key={i} className="text-[11px] text-ink-dim/70">⌖ {p.message}</p>
            ))}
          </motion.div>
        )}

        {flow.step === 'plan' && (
          <motion.div key="plan" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <h3 className="font-display text-lg text-ink">{flow.blueprint.phaseTitle}</h3>
              <Chip>{flow.blueprint.timeframeDays} days</Chip>
              <p className="w-full text-xs italic text-ink-dim">{flow.blueprint.rationale}</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {flow.blueprint.days.map((d) => (
                <motion.div key={d.day} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d.day * 0.05 }} className="rounded-xl border border-accent/20 bg-pane/[0.04] p-3 backdrop-blur-sm">
                  <p className="engraved !text-[9px] text-accent">Day {d.day} — {isoDatePlus(d.day - 1)}</p>
                  <p className="mb-1.5 font-display text-[13px] text-ink">{d.title}</p>
                  <ul className="space-y-1">
                    {d.tasks.map((t, i) => (
                      <li key={i} className="flex justify-between gap-2 text-[11px] text-ink-dim">
                        <span className="min-w-0 flex-1">{t.title}</span>
                        <span className="shrink-0 tabular-nums text-ink-dim/60">{t.time ? `${t.time} · ` : ''}{t.durationMin}m</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </div>
            <GlassButton variant="accent" size="lg" className="w-full" onClick={() => commit(flow.blueprint)} disabled={createTodo.isPending || committed}>
              {createTodo.isPending ? <Loader2 size={14} className="animate-spin" /> : committed ? <Check size={14} className="text-moss-soft" /> : null}
              {committed ? 'Committed — the matrix is populated' : 'Commit to Plan → inject into todos'}
            </GlassButton>
          </motion.div>
        )}

        {flow.step === 'retro' && (
          <motion.div key="retro" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mx-auto max-w-lg space-y-4 pt-4">
            <p className="engraved text-accent">Cycle complete — retrospective required</p>
            <p className="font-display text-sm text-ink">“{flow.plan.blueprint.goal}” — {flow.plan.blueprint.phaseTitle} ended {flow.plan.endsOn}.</p>
            <GlassTextarea rows={4} value={retroText} onChange={(e) => setRetroText(e.target.value)} placeholder="What got done? What slipped? What did the plan get wrong about your real days?" />
            <div className="flex gap-2">
              <GlassButton
                variant="accent"
                className="flex-1"
                disabled={!retroText.trim()}
                onClick={() => {
                  setGoal(flow.plan.blueprint.goal)
                  setTimeframe(flow.plan.blueprint.timeframeDays)
                  void draft([], retroText.trim())
                }}
              >
                Draft phase {flow.plan.phase + 1}
              </GlassButton>
              <GlassButton variant="ghost" onClick={() => { clearPlan(); setFlow({ step: 'goal' }) }}>
                Retire this goal
              </GlassButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
