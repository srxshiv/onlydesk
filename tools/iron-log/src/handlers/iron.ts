import type { ActionHandler } from '@onlydesk/tools-sdk'
import type { HealthLogEntry } from '@onlydesk/shared-types'

export type LoggedExercise = { exercise: string; weight: number; sets: number; reps: number; rpe: number | null; notes: string | null }

export type IronSession = {
  date: string
  exercises: LoggedExercise[]
  muscleGroups: string[]
  /** Total volume: Σ weight × sets × reps (kg). */
  volume: number
}

export type ParseWorkoutOutput = { session: IronSession; engine: 'gemini-2.5-pro' }

export type OracleOutput = {
  /** Ghost-text suggestion, null when there's no comparable history. */
  suggestion: string | null
  lastSessionDate: string | null
  muscleGroups: string[]
}

const INSTRUCTION = `You parse raw strength-training notation into structured exercises.
Input like "Squats 100kg 3x5, RPE 8. Leg press 200kg 4x10" means: squats at 100kg for 3 sets of 5 reps at RPE 8, then leg press at 200kg for 4 sets of 10.
Rules: weight in kg (convert lbs: 1lb = 0.4536kg, round to 0.5). "3x5" = sets x reps. RPE only if stated. notes for anything extra (paused, tempo, belt). muscleGroups: the primary groups this session hits (e.g. legs, chest, back, shoulders, arms, core).`

const RESPONSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    exercises: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          exercise: { type: 'string' },
          weight: { type: 'number' },
          sets: { type: 'integer', minimum: 1 },
          reps: { type: 'integer', minimum: 1 },
          rpe: { type: ['number', 'null'] },
          notes: { type: ['string', 'null'] },
        },
        required: ['exercise', 'weight', 'sets', 'reps', 'rpe', 'notes'],
      },
    },
    muscleGroups: { type: 'array', items: { type: 'string' } },
  },
  required: ['exercises', 'muscleGroups'],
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

/** parse-workout — Gemini turns set notation into a structured, persisted session. */
export const parseWorkout: ActionHandler<'health_log'> = async ({ input, ctx, runAgent }) => {
  const text = typeof input.text === 'string' ? input.text.trim() : ''
  if (!text) throw new Error('text is required')

  const result = await runAgent({ instruction: INSTRUCTION, prompt: text, responseSchema: RESPONSE_SCHEMA })
  const parsed = extractJson<{ exercises?: LoggedExercise[]; muscleGroups?: string[] }>(result.text)
  const exercises = (parsed?.exercises ?? []).filter((e) => e && typeof e.exercise === 'string' && Number.isFinite(e.weight) && Number.isFinite(e.sets) && Number.isFinite(e.reps))
  if (!exercises.length) throw new Error('Could not read any sets from that — try "Squats 100kg 3x5"')

  const session: IronSession = {
    date: new Date().toISOString().slice(0, 10),
    exercises,
    muscleGroups: (parsed?.muscleGroups ?? []).map((m) => m.toLowerCase()),
    volume: Math.round(exercises.reduce((v, e) => v + e.weight * e.sets * e.reps, 0)),
  }

  await ctx.write('health_log', { date: session.date, type: 'workout', payload: { kind: 'iron_log', ...session } } as never)
  const out: ParseWorkoutOutput = { session, engine: 'gemini-2.5-pro' }
  return out
}

type IronRow = HealthLogEntry & { payload: { kind?: string; exercises?: LoggedExercise[]; muscleGroups?: string[]; volume?: number } }

/**
 * oracle — pure history analysis (no LLM needed): find the last session that
 * hit this muscle group and propose a +2.5kg overload target on its top lift.
 */
export const oracle: ActionHandler<'health_log'> = async ({ input, ctx }) => {
  const group = typeof input.muscleGroup === 'string' ? input.muscleGroup.toLowerCase().trim() : ''
  const rows = (await ctx.readAny('health_log', { limit: 120 })) as unknown as IronRow[]
  const sessions = rows.filter((r) => r.type === 'workout' && r.payload?.kind === 'iron_log' && (r.payload.exercises?.length ?? 0) > 0)
  const match = group ? sessions.find((s) => (s.payload.muscleGroups ?? []).includes(group)) : sessions[0]

  if (!match) {
    const out: OracleOutput = { suggestion: null, lastSessionDate: null, muscleGroups: [] }
    return out
  }

  const top = [...match.payload.exercises!].sort((a, b) => b.weight * b.reps - a.weight * a.reps)[0]!
  const target = Math.round((top.weight + 2.5) * 2) / 2
  const when = daysAgoLabel(match.date)
  const out: OracleOutput = {
    suggestion: `${when}: ${top.exercise} ${top.weight}kg × ${top.reps}. Target: ${target}kg today.`,
    lastSessionDate: match.date,
    muscleGroups: match.payload.muscleGroups ?? [],
  }
  return out
}

const daysAgoLabel = (date: string): string => {
  const days = Math.round((Date.now() - new Date(date).getTime()) / 86_400_000)
  if (days <= 1) return 'Yesterday'
  if (days < 14) return days <= 8 ? 'Last week' : `${days} days ago`
  return `${Math.round(days / 7)} weeks ago`
}
