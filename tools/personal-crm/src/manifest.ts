import type { ToolManifest } from '@onlydesk/shared-types'

export const manifest: ToolManifest = {
  id: 'personal-crm',
  name: 'Personal CRM',
  description: 'A brass Rolodex that remembers people for you — log "had coffee with Alex, discussed AI harnesses", get decay timers and AI-drafted re-connect pings.',
  version: '0.1.0',
  category: 'casual',
  icon: { deskObject: 'frame', color: 'rose' },
  model: 'gemini-2.5-pro',
  contextScopes: ['relationships'],
  actions: [
    {
      id: 'parse-interaction',
      name: 'Parse interaction',
      description: 'Extracts the person, topic tags, and a relationship decay timer from natural text.',
      execution: 'inline',
      input: {
        type: 'object',
        properties: { text: { type: 'string', description: 'e.g. "Had coffee with Alex, discussed AI harnesses"' } },
        required: ['text'],
      },
    },
    {
      id: 'draft-pings',
      name: 'Draft re-connect pings',
      description: 'For contacts whose decay timer hit zero, drafts a short re-connect message from the last known context.',
      execution: 'queued',
      input: {
        type: 'object',
        properties: { contacts: { type: 'array', description: 'Overdue contacts: [{ id, name, lastNote, tags, daysSilent }]' } },
        required: ['contacts'],
      },
    },
  ],
  permissions: { read: ['relationships'], write: ['relationships'] },
  surfaces: { deskIcon: '@onlydesk/tool-personal-crm/ui#ToolDeskIcon', workspace: '@onlydesk/tool-personal-crm/ui#ToolWorkspace' },
}
