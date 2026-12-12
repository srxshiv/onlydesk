import type { ToolManifest } from '@onlydesk/shared-types'

export const manifest: ToolManifest = {
  id: 'goal-architect',
  name: 'Goal Architect',
  description: 'Interviews you about the goal, drafts a day-by-day blueprint, and pipes the plan straight into your todo matrix. When the cycle ends, it demands a retrospective.',
  version: '0.1.0',
  category: 'planning',
  icon: { deskObject: 'pen', color: 'sky' },
  model: 'gemini-2.5-pro',
  contextScopes: ['todos', 'projects', 'goals'],
  actions: [
    {
      id: 'interview',
      name: 'Clarifying interview',
      description: 'Asks 2-3 sharp questions about the ultimate goal and timeframe before drafting.',
      execution: 'inline',
      input: {
        type: 'object',
        properties: {
          goal: { type: 'string', description: 'The ultimate goal' },
          timeframeDays: { type: 'number', description: 'Cycle length in days (e.g. 7)' },
        },
        required: ['goal'],
      },
    },
    {
      id: 'blueprint',
      name: 'Draft the blueprint',
      description: 'Breaks the goal into a day-by-day roadmap, grounded in the interview answers and existing commitments.',
      execution: 'queued',
      input: {
        type: 'object',
        properties: {
          goal: { type: 'string' },
          timeframeDays: { type: 'number' },
          qa: { type: 'array', description: 'Interview [{question, answer}]' },
          retrospective: { type: 'string', description: 'Optional: last cycle retro notes, for phase 2+' },
        },
        required: ['goal', 'timeframeDays'],
      },
    },
  ],
  permissions: { read: ['todos', 'projects', 'goals'], write: ['todos', 'goals'] },
  surfaces: { deskIcon: '@onlydesk/tool-goal-architect/ui#ToolDeskIcon', workspace: '@onlydesk/tool-goal-architect/ui#ToolWorkspace' },
}
