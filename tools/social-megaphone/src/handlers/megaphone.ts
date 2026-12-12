import type { ActionHandler } from '@onlydesk/tools-sdk'

export type DraftedPost = {
  platform: 'X' | 'LinkedIn'
  postText: string
  /** LLM-written brief for the perfect accompanying photo. */
  artDirection: string
}

export type DraftPostsOutput = {
  milestone: string
  posts: DraftedPost[]
  engine: 'gemini-2.5-pro'
}

const INSTRUCTION = `You are the user's ghostwriter. You receive:
- ACHIEVEMENT: a recent technical milestone from their real work log
- VOICE SAMPLES: their actual past posts (this is the tone to clone — sentence length, emoji use, dryness, hashtags or lack thereof)
- PROJECTS: background on what they build

Write exactly 3 posts about the achievement: two for X (one punchy, one thread-opener style) and one for LinkedIn (slightly longer, still human, zero corporate cringe).
Clone the VOICE — if their samples are dry and lowercase, be dry and lowercase. Never invent metrics that aren't in the achievement.

For each post also write "artDirection": a one-sentence photographer's brief for the perfect accompanying image
(e.g. "A top-down, moody shot of a VS Code terminal showing a clean build exit, warm desk lamp in frame").`

const RESPONSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    posts: {
      type: 'array',
      minItems: 3,
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          platform: { type: 'string', enum: ['X', 'LinkedIn'] },
          postText: { type: 'string' },
          artDirection: { type: 'string' },
        },
        required: ['platform', 'postText', 'artDirection'],
      },
    },
  },
  required: ['posts'],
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

/** draft-posts — voice-cloned drafting from the freshest milestone. */
export const draftPosts: ActionHandler<'work_log' | 'projects' | 'social_voice'> = async ({ input, ctx, stream, runAgent }) => {
  stream({ type: 'progress', data: 'Reading your work log and voice samples' })
  const [workLog, voice, projects] = await Promise.all([
    ctx.readAny('work_log', { limit: 15 }),
    ctx.readAny('social_voice', { limit: 20 }),
    ctx.readAny('projects', { limit: 10 }),
  ])

  const milestone = typeof input.milestone === 'string' && input.milestone.trim() ? input.milestone.trim() : String((workLog[0] as { summary?: string } | undefined)?.summary ?? '')
  if (!milestone) throw new Error('Nothing to amplify — your work log is empty. Ship something first.')

  stream({ type: 'progress', data: `Cloning your voice from ${voice.length} past post(s)…` })
  const result = await runAgent({
    instruction: INSTRUCTION,
    prompt: `ACHIEVEMENT:\n${milestone}\n\nVOICE SAMPLES:\n${JSON.stringify(voice.map((v) => (v as { content?: string }).content).filter(Boolean), null, 1)}\n\nPROJECTS:\n${JSON.stringify(projects, null, 1)}`,
    responseSchema: RESPONSE_SCHEMA,
  })

  const parsed = extractJson<{ posts?: DraftedPost[] }>(result.text)
  const posts = (parsed?.posts ?? []).filter((p) => p && (p.platform === 'X' || p.platform === 'LinkedIn') && p.postText && p.artDirection).slice(0, 3)
  if (posts.length < 3) throw new Error('Gemini delivered fewer than three usable drafts — pull the lever again')

  stream({ type: 'progress', data: '3 drafts ready, art direction attached' })
  const out: DraftPostsOutput = { milestone, posts, engine: 'gemini-2.5-pro' }
  return out
}

/**
 * publish-drafts — the lever's destination. Platform OAuth (X/LinkedIn) is not
 * wired yet, so this records the publish intent and reports honestly.
 */
export const publishDrafts: ActionHandler<'work_log' | 'projects' | 'social_voice'> = async ({ input, stream }) => {
  const posts = Array.isArray(input.posts) ? (input.posts as DraftedPost[]) : []
  if (!posts.length) throw new Error('Nothing on the platen — draft posts first')
  stream({ type: 'progress', data: `Lever pulled: ${posts.length} draft(s) queued` })
  stream({ type: 'progress', data: 'Platform OAuth not connected yet — drafts are ready to copy out by hand' })
  return { queued: posts.length, published: false, note: 'X/LinkedIn OAuth wiring pending — copy the drafts manually for now.' }
}
