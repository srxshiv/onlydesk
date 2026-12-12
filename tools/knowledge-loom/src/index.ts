import { defineTool } from '@onlydesk/tools-sdk'
import { manifest } from './manifest.js'
import { weave } from './handlers/weave.js'

export const knowledgeLoomTool = defineTool({
  manifest,
  handlers: { weave },
})

export { manifest }
export type { WeaveOutput } from './handlers/weave.js'
