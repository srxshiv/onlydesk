import type { ActionHandler } from '@onlydesk/tools-sdk'

export type InterviewOutput = { questions: string[] }

export type BlueprintDay = {
  day: number
  title: string
  tasks: { title: string; durationMin: number; time: string | null }[]
}

export type BlueprintOutput = {
  goal: string
  timeframeDays: number
  phaseTitle: string
  rationale: string
  days: BlueprintDay[]
  engine: 'gemini-2.5-pro'
}

const INTERVIEW_INSTRUCTION = `You are a strategic planner about to break a goal into a daily roadmap. Before drafting,
ask exactly 2-3 SHARP clarifying questions — the ones whose answers would actually change the plan
(current level/starting point, hard constraints, definition of done). Never ask fluff like "how motivated are you".`

const INTERVIEW_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: { questions: { type: 'array', minItems: 2, maxItems: 3, items: { type: 'string' } } },
  required: ['questions'],
}

const BLUEPRINT_INSTRUCTION = `You are the Goal Architect: you turn an ultimate goal into a day-by-day blueprint.

You receive: the GOAL, TIMEFRAME in days, the user's INTERVIEW answers, their EXISTING commitments
(recurring habits + open todos, so you don't overload days), and optionally a RETROSPECTIVE from the
previous cycle (then this is the NEXT phase — build on what worked, fix what didn't).

Rules:
- One entry per day, 1-3 tasks per day, each task ≤ 90 minutes. Respect existing daily load.
- Tasks are concrete and verifiable ("Write 500 words of chapter 1", never "work on book").
- Early days build foundations; later days compound. Day titles read like blueprint annotations.
- phaseTitle: a drafting-table name for this phase ("Phase I — Foundations").
- rationale: 2 sentences on the strategy.`

const BLUEPRINT_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    phaseTitle: { type: 'string' },
    rationale: { type: 'string' },
    days: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          day: { type: 'integer', minimum: 1 },
          title: { type: 'string' },
          tasks: {
            type: 'array',
            minItems: 1,
            maxItems: 3,
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                durationMin: { type: 'integer', minimum: 10, maximum: 120 },
                time: { type: ['string', 'null'] },
              },
              required: ['title', 'durationMin', 'time'],
            },
          },
        },
        required: ['day', 'title', 'tasks'],
      },
    },
  },
  required: ['phaseTitle', 'rationale', 'days'],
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

/** interview — 2-3 sharp clarifying questions, instantly. */
export const interview: ActionHandler<'todos' | 'projects' | 'goals'> = async ({ input, runAgent }) => {
  const goal = typeof input.goal === 'string' ? input.goal.trim() : ''
  if (!goal) throw new Error('State the goal first')
  const days = Number(input.timeframeDays) || 7

  const result = await runAgent({ instruction: INTERVIEW_INSTRUCTION, prompt: `GOAL: ${goal}\nTIMEFRAME: ${days} days`, responseSchema: INTERVIEW_SCHEMA })
  const parsed = extractJson<InterviewOutput>(result.text)
  if (!parsed?.questions?.length) throw new Error('The architect had no questions — suspicious. Try again.')
  return { questions: parsed.questions.slice(0, 3) }
}

/** blueprint — the day-by-day roadmap, grounded in answers + existing load. */
export const blueprint: ActionHandler<'todos' | 'projects' | 'goals'> = async ({ input, ctx, stream, runAgent }) => {
  const goal = typeof input.goal === 'string' ? input.goal.trim() : ''
  if (!goal) throw new Error('goal is required')
  const timeframeDays = Math.min(30, Math.max(1, Number(input.timeframeDays) || 7))
  const qa = Array.isArray(input.qa) ? (input.qa as { question: string; answer: string }[]) : []
  const retrospective = typeof input.retrospective === 'string' ? input.retrospective : ''

  stream({ type: 'progress', data: 'Surveying existing commitments' })
  const todos = await ctx.readAny('todos', { limit: 60 })
  type TodoRow = { title?: string; recurrence?: string; status?: string }
  const load = (todos as TodoRow[]).filter((t) => t.status === 'open').map((t) => ({ title: t.title, recurring: t.recurrence !== 'none' }))

  stream({ type: 'progress', data: `Drafting a ${timeframeDays}-day blueprint…` })
  const result = await runAgent({
    instruction: BLUEPRINT_INSTRUCTION,
    prompt: `GOAL: ${goal}\nTIMEFRAME: ${timeframeDays} days, starting ${new Date().toISOString().slice(0, 10)}\n\nINTERVIEW:\n${JSON.stringify(qa, null, 1)}\n\nEXISTING COMMITMENTS:\n${JSON.stringify(load, null, 1)}${retrospective ? `\n\nLAST CYCLE RETROSPECTIVE:\n${retrospective}` : ''}`,
    responseSchema: BLUEPRINT_SCHEMA,
  })

  const parsed = extractJson<Omit<BlueprintOutput, 'goal' | 'timeframeDays' | 'engine'>>(result.text)
  if (!parsed?.days?.length) throw new Error('The blueprint came back blank — re-run')

  stream({ type: 'progress', data: `${parsed.days.length} days drafted (${parsed.days.reduce((n, d) => n + d.tasks.length, 0)} tasks)` })
  const out: BlueprintOutput = {
    goal,
    timeframeDays,
    phaseTitle: parsed.phaseTitle ?? 'Phase I',
    rationale: parsed.rationale ?? '',
    days: parsed.days.slice(0, timeframeDays),
    engine: 'gemini-2.5-pro',
  }
  return out
}
