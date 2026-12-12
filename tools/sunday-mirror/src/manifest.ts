import type { ToolManifest } from '@onlydesk/shared-types'

export const manifest: ToolManifest = {
  id: 'sunday-mirror',
  name: 'Sunday Mirror',
  description: 'A weekly synthesis from a ruthless executive coach — work output vs. fitness vs. mood, deltas called out, no flattery. Wipe the fog to read it.',
  version: '0.1.0',
  category: 'planning',
  icon: { deskObject: 'frame', color: 'violet' },
  model: 'gemini-2.5-pro',
  contextScopes: ['health_log', 'work_log', 'todos'],
  actions: [
    {
      id: 'synthesize',
      name: 'Run the weekly synthesis',
      description: 'Cross-scope analysis of the last 7 days: shipped work vs. training vs. daily check-ins, delivered as sharp coaching verdicts.',
      execution: 'queued',
      input: { type: 'object', properties: {} },
    },
  ],
  permissions: { read: ['health_log', 'work_log', 'todos'], write: [] },
  surfaces: { deskIcon: '@onlydesk/tool-sunday-mirror/ui#ToolDeskIcon', workspace: '@onlydesk/tool-sunday-mirror/ui#ToolWorkspace' },
}
