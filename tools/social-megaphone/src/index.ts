import { defineTool } from '@onlydesk/tools-sdk'
import { manifest } from './manifest.js'
import { draftPosts, publishDrafts } from './handlers/megaphone.js'

export const socialMegaphoneTool = defineTool({
  manifest,
  handlers: {
    'draft-posts': draftPosts,
    'publish-drafts': publishDrafts,
  },
})

export { manifest }
export type { DraftedPost, DraftPostsOutput } from './handlers/megaphone.js'
