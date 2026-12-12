import type { ToolManifest } from '@onlydesk/shared-types'

export const manifest: ToolManifest = {
  id: 'social-megaphone',
  name: 'Social Megaphone',
  description: 'Turns your latest shipped work into three posts that sound like you — drafted from your work log in your own past voice, with art direction for the photo.',
  version: '0.1.0',
  category: 'creative',
  icon: { deskObject: 'pen', color: 'orange' },
  model: 'gemini-2.5-pro',
  contextScopes: ['work_log', 'projects', 'social_voice'],
  actions: [
    {
      id: 'draft-posts',
      name: 'Draft posts from latest milestone',
      description: 'Cross-references a recent work_log achievement against your social_voice tone and drafts 3 platform-ready posts with art direction.',
      execution: 'queued',
      input: {
        type: 'object',
        properties: { milestone: { type: 'string', description: 'Optional: a specific achievement to amplify; defaults to the freshest work_log entry' } },
      },
    },
    {
      id: 'publish-drafts',
      name: 'Publish drafts',
      description: 'Queues drafts for publishing (platform OAuth wiring pending — currently records the pull of the lever).',
      execution: 'queued',
      input: { type: 'object', properties: { posts: { type: 'array', description: 'The drafted posts to publish' } } },
    },
  ],
  permissions: { read: ['work_log', 'projects', 'social_voice'], write: [] },
  surfaces: { deskIcon: '@onlydesk/tool-social-megaphone/ui#ToolDeskIcon', workspace: '@onlydesk/tool-social-megaphone/ui#ToolWorkspace' },
}
