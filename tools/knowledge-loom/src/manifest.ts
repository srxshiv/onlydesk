import type { ToolManifest } from '@onlydesk/shared-types'

export const manifest: ToolManifest = {
  id: 'knowledge-loom',
  name: 'Knowledge Loom',
  description: 'Feed it an article or URL; it pulls the core thesis and pins red string from the idea to the projects of yours it actually applies to — with implementation steps.',
  version: '0.1.0',
  category: 'professional',
  icon: { deskObject: 'notebook', color: 'emerald' },
  model: 'gemini-2.5-pro',
  contextScopes: ['projects', 'skills'],
  actions: [
    {
      id: 'weave',
      name: 'Weave knowledge into projects',
      description: 'Scrapes a URL (or takes pasted text), extracts core principles, and cross-references them against your active projects.',
      execution: 'queued',
      input: {
        type: 'object',
        properties: {
          url: { type: 'string', description: 'Article URL to scrape' },
          text: { type: 'string', description: 'Or: pasted article text' },
        },
      },
    },
  ],
  permissions: { read: ['projects', 'skills'], write: [] },
  surfaces: { deskIcon: '@onlydesk/tool-knowledge-loom/ui#ToolDeskIcon', workspace: '@onlydesk/tool-knowledge-loom/ui#ToolWorkspace' },
}
