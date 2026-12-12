import type { ToolManifest } from '@onlydesk/shared-types'

export const manifest: ToolManifest = {
  id: 'iron-log',
  name: 'Iron Log',
  description: 'Type your sets like a human — "Squats 100kg 3x5 RPE 8" — get structured training history, an Oracle that remembers your last session, and a volume curve.',
  version: '0.1.0',
  category: 'health',
  icon: { deskObject: 'dumbbell', color: 'sky' },
  model: 'gemini-2.5-pro',
  contextScopes: ['health_log'],
  actions: [
    {
      id: 'parse-workout',
      name: 'Parse workout text',
      description: 'Parses raw set notation into structured exercises and logs the session to health_log.',
      execution: 'inline',
      input: {
        type: 'object',
        properties: { text: { type: 'string', description: 'Raw workout text, e.g. "Squats 100kg 3x5, RPE 8. Leg press 200kg 4x10"' } },
        required: ['text'],
      },
    },
    {
      id: 'oracle',
      name: 'Oracle suggestion',
      description: 'Scans training history for the last comparable session and suggests today’s progressive-overload target.',
      execution: 'inline',
      input: { type: 'object', properties: { muscleGroup: { type: 'string', description: 'Optional muscle group filter' } } },
    },
  ],
  permissions: { read: ['health_log'], write: ['health_log'] },
  surfaces: { deskIcon: '@onlydesk/tool-iron-log/ui#ToolDeskIcon', workspace: '@onlydesk/tool-iron-log/ui#ToolWorkspace' },
}
