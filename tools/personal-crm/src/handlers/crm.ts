import type { ActionHandler } from '@onlydesk/tools-sdk'

export type ParsedInteraction = {
  name: string
  note: string
  tags: string[]
  /** Suggested silence budget before a ping fires, inferred from closeness cues. */
  decayDays: number
}

export type PingDraft = { id: string; draft: string }

const PARSE_INSTRUCTION = `You extract relationship touchpoints from natural text.
"Had coffee with Alex, discussed AI harnesses" → name "Alex", note summarizing what happened, topical tags, and decayDays:
how many days of silence before the user should reconnect. Close friends/frequent collaborators → 30; professional contacts → 60; loose acquaintances → 90. Default 60.`

const PARSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    note: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    decayDays: { type: 'integer', minimum: 7, maximum: 365 },
  },
  required: ['name', 'note', 'tags', 'decayDays'],
}

const PING_INSTRUCTION = `You draft short, warm re-connect messages (2-3 sentences, no subject line, sound human not salesy).
You receive contacts the user has gone quiet on, with the last known context. Reference that context naturally
("been thinking about that AI harness conversation…"). Output one draft per contact, keyed by id.`

const PING_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    drafts: {
      type: 'array',
      items: { type: 'object', properties: { id: { type: 'string' }, draft: { type: 'string' } }, required: ['id', 'draft'] },
    },
  },
  required: ['drafts'],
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

/** parse-interaction — entity extraction; the UI owns the create-vs-merge decision. */
export const parseInteraction: ActionHandler<'relationships'> = async ({ input, runAgent }) => {
  const text = typeof input.text === 'string' ? input.text.trim() : ''
  if (!text) throw new Error('text is required')

  const result = await runAgent({ instruction: PARSE_INSTRUCTION, prompt: text, responseSchema: PARSE_SCHEMA })
  const parsed = extractJson<ParsedInteraction>(result.text)
  if (!parsed?.name?.trim()) throw new Error('Could not work out who that was about — name them explicitly')

  const out: ParsedInteraction = {
    name: parsed.name.trim(),
    note: parsed.note?.trim() || text,
    tags: Array.isArray(parsed.tags) ? parsed.tags.map((t) => t.toLowerCase()) : [],
    decayDays: Number.isFinite(parsed.decayDays) ? Math.min(365, Math.max(7, parsed.decayDays)) : 60,
  }
  return out
}

/** draft-pings — one warm re-connect draft per decayed contact. */
export const draftPings: ActionHandler<'relationships'> = async ({ input, stream, runAgent }) => {
  const contacts = Array.isArray(input.contacts) ? (input.contacts as { id: string; name: string; lastNote: string; tags: string[]; daysSilent: number }[]) : []
  if (!contacts.length) throw new Error('No decayed contacts supplied')

  stream({ type: 'progress', data: `Drafting pings for ${contacts.length} contact(s)…` })
  const result = await runAgent({ instruction: PING_INSTRUCTION, prompt: JSON.stringify(contacts, null, 1), responseSchema: PING_SCHEMA })
  const parsed = extractJson<{ drafts?: PingDraft[] }>(result.text)
  const drafts = (parsed?.drafts ?? []).filter((d) => d.id && d.draft)
  if (!drafts.length) throw new Error('Gemini produced no usable drafts')

  stream({ type: 'progress', data: `${drafts.length} ping(s) drafted` })
  return { drafts }
}
