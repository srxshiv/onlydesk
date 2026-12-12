import type { ActionHandler } from '@onlydesk/tools-sdk'

export type WeaveOutput = {
  source: string
  core_thesis: string
  applicable_projects: { project: string; relevance: string }[]
  direct_implementation_steps: { project: string; step: string }[]
  engine: 'gemini-2.5-pro'
}

const INSTRUCTION = `You are "The Alchemist" — you transmute reading into action.
You receive an ARTICLE and the user's real PROJECTS (with tech stacks) and SKILLS.

Extract:
- core_thesis: the article's single load-bearing idea, in two sentences max, no fluff.
- applicable_projects: ONLY the user's projects where this idea genuinely applies, with a one-line "relevance" tying article concept → project reality. If it doesn't apply anywhere, return an empty array — do not force it.
- direct_implementation_steps: concrete, codebase-shaped steps ("add a partial index on ctx_todo(user_id) WHERE status='open'"), each tagged with the project it belongs to. 2-4 steps per applicable project.`

const RESPONSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    core_thesis: { type: 'string' },
    applicable_projects: {
      type: 'array',
      items: { type: 'object', properties: { project: { type: 'string' }, relevance: { type: 'string' } }, required: ['project', 'relevance'] },
    },
    direct_implementation_steps: {
      type: 'array',
      items: { type: 'object', properties: { project: { type: 'string' }, step: { type: 'string' } }, required: ['project', 'step'] },
    },
  },
  required: ['core_thesis', 'applicable_projects', 'direct_implementation_steps'],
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

/** Crude but dependency-free article extraction: strip scripts/styles/tags, collapse whitespace. */
const scrape = async (url: string): Promise<string> => {
  const res = await fetch(url, { headers: { 'user-agent': 'onlydesk-knowledge-loom/0.1 (+article reader)' }, signal: AbortSignal.timeout(15_000) })
  if (!res.ok) throw new Error(`Could not fetch the article (HTTP ${res.status})`)
  const html = await res.text()
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length < 300) throw new Error('That page yielded almost no readable text — paste the article instead')
  return text.slice(0, 24_000)
}

/** weave — scrape/accept the article, then cross-reference against real projects. */
export const weave: ActionHandler<'projects' | 'skills'> = async ({ input, ctx, stream, runAgent }) => {
  const url = typeof input.url === 'string' ? input.url.trim() : ''
  let article = typeof input.text === 'string' ? input.text.trim() : ''
  let source = 'pasted text'

  if (!article && url) {
    stream({ type: 'progress', data: `Scraping ${new URL(url).hostname}…` })
    article = await scrape(url)
    source = url
  }
  if (!article) throw new Error('Give me a URL or paste the article')

  stream({ type: 'progress', data: 'Reading your projects and skills' })
  const [projects, skills] = await Promise.all([ctx.readAny('projects', { limit: 12 }), ctx.readAny('skills', { limit: 30 })])
  if (!projects.length) throw new Error('No projects in your context — the Loom has nothing to tie the string to')

  stream({ type: 'progress', data: 'The Alchemist is cross-referencing…' })
  const result = await runAgent({
    instruction: INSTRUCTION,
    prompt: `ARTICLE:\n${article}\n\nPROJECTS:\n${JSON.stringify(projects, null, 1)}\n\nSKILLS:\n${JSON.stringify(skills.map((s) => (s as { name?: string }).name).filter(Boolean))}`,
    responseSchema: RESPONSE_SCHEMA,
  })

  const parsed = extractJson<Omit<WeaveOutput, 'source' | 'engine'>>(result.text)
  if (!parsed?.core_thesis) throw new Error('Gemini could not distill a thesis from that article')

  stream({ type: 'progress', data: `Thesis pinned; ${parsed.applicable_projects?.length ?? 0} project(s) connected` })
  const out: WeaveOutput = {
    source,
    core_thesis: parsed.core_thesis,
    applicable_projects: parsed.applicable_projects ?? [],
    direct_implementation_steps: parsed.direct_implementation_steps ?? [],
    engine: 'gemini-2.5-pro',
  }
  return out
}
