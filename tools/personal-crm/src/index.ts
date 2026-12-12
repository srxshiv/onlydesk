import { defineTool } from '@onlydesk/tools-sdk'
import { manifest } from './manifest.js'
import { draftPings, parseInteraction } from './handlers/crm.js'

export const personalCrmTool = defineTool({
  manifest,
  handlers: {
    'parse-interaction': parseInteraction,
    'draft-pings': draftPings,
  },
})

export { manifest }
export type { ParsedInteraction, PingDraft } from './handlers/crm.js'
