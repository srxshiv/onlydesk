import { defineTool } from '@onlydesk/tools-sdk'
import { manifest } from './manifest.js'
import { synthesize } from './handlers/synthesize.js'

export const sundayMirrorTool = defineTool({
  manifest,
  handlers: { synthesize },
})

export { manifest }
export type { MirrorVerdict, SynthesisOutput } from './handlers/synthesize.js'
