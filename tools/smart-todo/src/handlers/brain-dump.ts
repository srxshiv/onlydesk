import type { ActionHandler } from '@onlydesk/tools-sdk'
import type { TodoEntry } from '@onlydesk/shared-types'

export type EisenhowerQuadrant = 'do' | 'schedule' | 'delegate' | 'delete'

export type TriagedTask = {
  title: string
  durationMin: number
  urgent: boolean
  important: boolean
  quadrant: EisenhowerQuadrant
  reason: string
  tags: string[]
}

export type BrainDumpOutput = {
  tasks: TriagedTask[]
  todos: TodoEntry[]
  engine: 'gemini-2.5-pro'
}

const INSTRUCTION = `You triage chaotic brain dumps. You receive a raw multi-paragraph dump and the user's
ACTIVE PROJECTS (with dates). Extract every distinct actionable task.

For each task:
- title: clean imperative phrase.
- durationMin: honest estimate in minutes (15-240).
- urgent: time-pressured NOW (deadline soon, blocking someone, explicitly "today/asap", or tied to a project ending soon).
- important: moves a real project/goal forward (cross-reference the ACTIVE PROJECTS) vs. busywork.
- quadrant: urgent&important→"do", important only→"schedule", urgent only→"delegate", neither→"delete".
- reason: one short line justifying the quadrant, referencing a project where relevant.
- tags: lowercase topics.
Do NOT merge distinct tasks. Do NOT invent tasks that aren't in the dump.`

const RESPONSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    tasks: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          durationMin: { type: 'integer', minimum: 5, maximum: 480 },
          urgent: { type: 'boolean' },
          important: { type: 'boolean' },
          quadrant: { type: 'string', enum: ['do', 'schedule', 'delegate', 'delete'] },
          reason: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
        },
        required: ['title', 'durationMin', 'urgent', 'important', 'quadrant', 'reason', 'tags'],
      },
    },
  },
  required: ['tasks'],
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

/**
 * brain-dump — chaos in, triaged tasks out. Each extracted task is persisted
 * as a todo tagged with its quadrant, so the matrix view survives reloads.
 */
export const brainDump: ActionHandler<'todos' | 'projects'> = async ({ input, ctx, stream, runAgent }) => {
  const text = typeof input.text === 'string' ? input.text.trim() : ''
  if (!text) throw new Error('The dump is empty. Impressive, but empty.')

  stream({ type: 'progress', data: 'Reading active projects for triage context' })
  const projects = await ctx.readAny('projects', { limit: 12 })

  stream({ type: 'progress', data: 'Untangling the dump…' })
  const result = await runAgent({
    instruction: INSTRUCTION,
    prompt: `Today is ${new Date().toISOString().slice(0, 10)}.\n\nACTIVE PROJECTS:\n${JSON.stringify(projects, null, 1)}\n\nBRAIN DUMP:\n${text}`,
    responseSchema: RESPONSE_SCHEMA,
  })

  const parsed = extractJson<{ tasks?: TriagedTask[] }>(result.text)
  const tasks = (parsed?.tasks ?? []).filter((t) => t?.title && ['do', 'schedule', 'delegate', 'delete'].includes(t.quadrant))
  if (!tasks.length) throw new Error('Not one actionable task in there. Was that a diary entry?')

  stream({ type: 'progress', data: `${tasks.length} task(s) extracted — filing into quadrants` })
  const todos: TodoEntry[] = []
  for (const t of tasks) {
    todos.push(
      await ctx.write('todos', {
        title: t.title,
        dueDate: t.quadrant === 'do' ? new Date().toISOString().slice(0, 10) : null,
        time: null,
        recurrence: 'none',
        recurrenceDays: [],
        tags: [...new Set([...t.tags.map((x) => x.toLowerCase()), `eis:${t.quadrant}`, `est:${t.durationMin}`])],
        completions: [],
        status: 'open',
      }),
    )
  }

  const out: BrainDumpOutput = { tasks, todos, engine: 'gemini-2.5-pro' }
  return out
}
