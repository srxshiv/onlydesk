'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { BrainCircuit, Clock, Loader2 } from 'lucide-react'
import { asApiError, cn, GlassButton, GlassTextarea, useInvocation, useInvokeAction, useScopeRecords, useUpdateRecord, isoDate, type AnyRecordRow } from '@onlydesk/tool-ui-kit'
import type { TodoEntry } from '@onlydesk/shared-types'
import type { BrainDumpOutput, EisenhowerQuadrant, TriagedTask } from '../handlers/brain-dump'

type FlightTask = TriagedTask & { todoId: string }

const QUADRANTS: { id: EisenhowerQuadrant; name: string; hint: string; tone: string }[] = [
  { id: 'do', name: 'Do', hint: 'urgent + important', tone: 'border-clay/30' },
  { id: 'schedule', name: 'Schedule', hint: 'important, not urgent', tone: 'border-accent/30' },
  { id: 'delegate', name: 'Delegate', hint: 'urgent, not important', tone: 'border-line/20' },
  { id: 'delete', name: 'Delete', hint: 'neither — be honest', tone: 'border-line/[0.12]' },
]

/**
 * The Brain Dump — paste chaos, watch it triage itself. Tasks materialize in a
 * pile under the textarea, then fly one-by-one (layoutId morphs with the house
 * thud spring) into their Eisenhower quadrants. Drag any task onto the
 * time-blocker strip to pin it to a Pomodoro slot today.
 */
export const BrainDumpView = () => {
  const invoke = useInvokeAction()
  const [text, setText] = useState('')
  const [invocationId, setInvocationId] = useState<string | null>(null)
  const [tasks, setTasks] = useState<FlightTask[]>([])
  const [sortedCount, setSortedCount] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const invocation = useInvocation(invocationId)
  const running = invocation.data?.status === 'pending' || invocation.data?.status === 'running'

  // When the triage lands: stage all tasks in the pile, then release them to
  // their quadrants one every 140ms — the sorting animation.
  useEffect(() => {
    if (invocation.data?.status !== 'succeeded' || !invocationId) return
    const out = invocation.data.output as unknown as BrainDumpOutput | null
    if (!out) return
    const flights = out.tasks.map((t, i) => ({ ...t, todoId: out.todos[i]?.id ?? `${i}` }))
    setTasks(flights)
    setSortedCount(0)
    setInvocationId(null)
    let n = 0
    const timer = setInterval(() => {
      n += 1
      setSortedCount(n)
      if (n >= flights.length) clearInterval(timer)
    }, 140)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invocation.data?.status])

  const dump = async () => {
    setError(null)
    if (!text.trim()) return
    try {
      const inv = await invoke.mutateAsync({ toolId: 'smart-todo', actionId: 'brain-dump', input: { text: text.trim() } })
      setInvocationId(inv.id)
      setTasks([])
    } catch (e) {
      setError(asApiError(e).message)
    }
  }

  const unsorted = tasks.slice(sortedCount)
  const sorted = tasks.slice(0, sortedCount)

  return (
    <div className="flex h-full flex-col gap-4 lg:flex-row">
      <div className="flex flex-col gap-3 lg:w-[34%]">
        <GlassTextarea value={text} onChange={(e) => setText(e.target.value)} rows={7} placeholder={'Empty your head. Paragraphs, fragments, guilt — all of it.\n\n"need to fix the auth bug before friday demo, also mum\'s birthday gift, gym membership renewal, write that blog post about the migration…"'} />
        <GlassButton variant="accent" onClick={dump} disabled={running || invoke.isPending}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <BrainCircuit size={14} />}
          {running ? 'Untangling…' : 'Triage the chaos'}
        </GlassButton>
        {(error || invocation.data?.status === 'failed') && <p className="rounded-lg border border-clay/25 bg-clay/10 px-3 py-2 text-xs text-clay-soft">{error ?? invocation.data?.error}</p>}
        {running && (invocation.data?.progress ?? []).map((p, i) => <p key={i} className="px-1 text-[11px] text-ink-dim/70">⌖ {p.message}</p>)}

        {/* The pile awaiting sorting */}
        {unsorted.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {unsorted.map((t) => (
              <motion.span key={t.todoId} layoutId={`bd-${t.todoId}`} className="rounded-lg border border-line/[0.14] bg-pane/[0.07] px-2 py-1 text-[10px] text-ink/80">
                {t.title}
              </motion.span>
            ))}
          </div>
        )}
        <TimeBlocker />
      </div>

      {/* The Eisenhower Matrix */}
      <div className="grid min-h-[420px] flex-1 grid-cols-2 grid-rows-2 gap-2">
        {QUADRANTS.map((q) => (
          <div key={q.id} className={cn('pane-edge flex flex-col rounded-2xl border bg-pane/[0.04] p-3 backdrop-blur-xl', q.tone)}>
            <p className="font-display text-sm text-ink">{q.name}</p>
            <p className="mb-2 text-[9px] uppercase tracking-wider text-ink-dim/60">{q.hint}</p>
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
              {sorted
                .filter((t) => t.quadrant === q.id)
                .map((t) => (
                  <TaskChip key={t.todoId} task={t} />
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** A triaged task — draggable onto the time strip; lands with the house thud. */
const TaskChip = ({ task }: { task: FlightTask }) => {
  const update = useUpdateRecord('todos')

  const onDragEnd = (e: MouseEvent | TouchEvent | PointerEvent, info: { point: { x: number; y: number } }) => {
    const el = document
      .elementsFromPoint(info.point.x - window.scrollX, info.point.y - window.scrollY)
      .map((n) => (n instanceof HTMLElement ? n.closest<HTMLElement>('[data-slot]') : null))
      .find(Boolean)
    if (el?.dataset.slot) {
      update.mutate({ id: task.todoId, patch: { dueDate: isoDate(new Date()), time: el.dataset.slot } })
    }
  }

  return (
    <motion.div
      layoutId={`bd-${task.todoId}`}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      drag
      dragSnapToOrigin
      dragMomentum={false}
      onDragEnd={onDragEnd}
      whileDrag={{ scale: 1.05, zIndex: 60 }}
      className="cursor-grab rounded-lg border border-line/[0.1] bg-pane/[0.06] px-2.5 py-1.5 active:cursor-grabbing"
      title={task.reason}
    >
      <p className="text-[11px] leading-snug text-ink/90">{task.title}</p>
      <p className="mt-0.5 flex items-center gap-1 text-[9px] text-ink-dim/60">
        <Clock size={8} /> ~{task.durationMin}m · {task.reason}
      </p>
    </motion.div>
  )
}

/** Vertical Pomodoro strip: 08:00–20:00 in 30-min slots; drop a task to block it. */
const TimeBlocker = () => {
  const records = useScopeRecords('todos')
  const today = isoDate(new Date())
  const blocked = ((records.data ?? []) as unknown as (AnyRecordRow & TodoEntry)[]).filter((t) => t.dueDate === today && t.time && t.status === 'open')
  const stripRef = useRef<HTMLDivElement>(null)

  const slots: string[] = []
  for (let h = 8; h < 20; h++) for (const m of ['00', '30']) slots.push(`${String(h).padStart(2, '0')}:${m}`)

  return (
    <div className="min-h-0 flex-1">
      <p className="engraved mb-1.5">Today’s blocks</p>
      <div ref={stripRef} className="max-h-56 space-y-px overflow-y-auto rounded-xl border border-line/[0.08] bg-pane/[0.03] p-1.5">
        {slots.map((slot) => {
          const hit = blocked.find((t) => t.time === slot)
          return (
            <div key={slot} data-slot={slot} className={cn('flex items-center gap-2 rounded-md px-2 py-1 transition-colors', hit ? 'bg-accent/15' : 'hover:bg-pane/[0.06]')}>
              <span className="w-10 shrink-0 text-[9px] tabular-nums text-ink-dim/50">{slot}</span>
              {hit ? <span className="truncate text-[10px] text-ink/90">{hit.title}</span> : <span className="h-px flex-1 bg-line/[0.07]" />}
            </div>
          )
        })}
      </div>
      <p className="mt-1 px-1 text-[9px] italic text-ink-dim/50">drag a triaged task onto a slot</p>
    </div>
  )
}
