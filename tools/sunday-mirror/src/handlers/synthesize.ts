import type { ActionHandler } from '@onlydesk/tools-sdk'

export type MirrorVerdict = { area: 'work' | 'fitness' | 'mood' | 'balance'; observation: string }

export type SynthesisOutput = {
  weekOf: string
  headline: string
  /** 0-100 — how sustainably this week was lived, not how hard. */
  score: number
  verdicts: MirrorVerdict[]
  adjustments: string[]
  engine: 'gemini-2.5-pro'
}

const INSTRUCTION = `You are a sharp, ruthless, highly analytical executive coach reviewing one week of a
person's real telemetry: work log entries, training sessions, daily mood/energy check-ins, and todo completion.

Your job is the DELTA ANALYSIS between output and recovery:
- Did work output rise while training or mood fell? Name it. ("You shipped 5 features and skipped 3 workouts. Burnout imminent. Adjust.")
- Did they check off habits but ship nothing? Call out productive procrastination.
- Are mood/energy trending against workload? Quantify when the data allows.

Style: terse, surgical, zero flattery, zero hedging. Second person. Each verdict ≤ 2 sentences.
But be ACCURATE — every claim must trace to the data given. If a signal is missing (e.g. no check-ins), say so bluntly.

score: 0-100 for sustainability of this week's pattern (not effort).
adjustments: 2-4 concrete orders for next week, imperative voice.`

const RESPONSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    headline: { type: 'string', description: 'One brutal line summarizing the week' },
    score: { type: 'integer', minimum: 0, maximum: 100 },
    verdicts: {
      type: 'array',
      minItems: 2,
      items: {
        type: 'object',
        properties: {
          area: { type: 'string', enum: ['work', 'fitness', 'mood', 'balance'] },
          observation: { type: 'string' },
        },
        required: ['area', 'observation'],
      },
    },
    adjustments: { type: 'array', minItems: 2, items: { type: 'string' } },
  },
  required: ['headline', 'score', 'verdicts', 'adjustments'],
}

const extractJson = <T>(text: string): T | null => {
  try {
    return JSON.parse(text) as T
  } catch {
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    if (start < 0 || end <= start) return null
    try {
      return JSON.parse(text.slice(start, end + 1)) as T
    } catch {
      return null
    }
  }
}

/** synthesize — the cross-scope weekly delta, in the coach's voice. */
export const synthesize: ActionHandler<'health_log' | 'work_log' | 'todos'> = async ({ ctx, stream, runAgent }) => {
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString()

  stream({ type: 'progress', data: 'Pulling 7 days across work, training, mood, and tasks' })
  const [health, work, todos] = await Promise.all([
    ctx.readAny('health_log', { limit: 60, since: weekAgo }),
    ctx.readAny('work_log', { limit: 30, since: weekAgo }),
    ctx.readAny('todos', { limit: 100 }),
  ])

  type HealthRow = { date?: string; type?: string; payload?: { kind?: string; mood?: number; energy?: number; waterMl?: number; volume?: number; muscleGroups?: string[] } }
  const checkins = (health as HealthRow[]).filter((h) => h.payload?.kind === 'daily_checkin').map((h) => ({ date: h.date, mood: h.payload?.mood, energy: h.payload?.energy, waterMl: h.payload?.waterMl }))
  const workouts = (health as HealthRow[]).filter((h) => h.type === 'workout').map((h) => ({ date: h.date, volume: h.payload?.volume, groups: h.payload?.muscleGroups }))

  type TodoRow = { title?: string; recurrence?: string; recurrenceDays?: number[]; completions?: string[]; status?: string }
  const weekAgoDate = weekAgo.slice(0, 10)
  const habits = (todos as TodoRow[])
    .filter((t) => t.recurrence && t.recurrence !== 'none')
    .map((t) => ({ title: t.title, scheduledPerWeek: t.recurrence === 'daily' ? 7 : (t.recurrenceDays?.length ?? 0), completedThisWeek: (t.completions ?? []).filter((c) => c >= weekAgoDate).length }))

  const signals = (checkins.length ? 1 : 0) + (workouts.length ? 1 : 0) + (work.length ? 1 : 0) + (habits.length ? 1 : 0)
  if (signals === 0) throw new Error('Seven days of total silence across every scope. The mirror has nothing to reflect — live a little first.')

  stream({ type: 'progress', data: `Synthesizing ${work.length} work entries, ${workouts.length} sessions, ${checkins.length} check-ins…` })
  const result = await runAgent({
    instruction: INSTRUCTION,
    prompt: `WEEK ENDING ${new Date().toISOString().slice(0, 10)}\n\nWORK LOG:\n${JSON.stringify(work, null, 1)}\n\nTRAINING SESSIONS:\n${JSON.stringify(workouts, null, 1)}\n\nDAILY CHECK-INS (mood/energy 1-5):\n${JSON.stringify(checkins, null, 1)}\n\nHABIT COMPLETION THIS WEEK:\n${JSON.stringify(habits, null, 1)}`,
    responseSchema: RESPONSE_SCHEMA,
  })

  const parsed = extractJson<Omit<SynthesisOutput, 'weekOf' | 'engine'>>(result.text)
  if (!parsed?.headline) throw new Error('The coach was speechless — run it again')

  stream({ type: 'progress', data: 'Verdict delivered. Breathe on the glass.' })
  const out: SynthesisOutput = {
    weekOf: new Date().toISOString().slice(0, 10),
    headline: parsed.headline,
    score: Math.min(100, Math.max(0, parsed.score ?? 50)),
    verdicts: parsed.verdicts ?? [],
    adjustments: parsed.adjustments ?? [],
    engine: 'gemini-2.5-pro',
  }
  return out
}
