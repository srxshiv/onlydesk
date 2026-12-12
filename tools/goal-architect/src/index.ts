import { defineTool } from '@onlydesk/tools-sdk'
import { manifest } from './manifest.js'
import { blueprint, interview } from './handlers/architect.js'

export const goalArchitectTool = defineTool({
  manifest,
  handlers: { interview, blueprint },
})

export { manifest }
export type { BlueprintDay, BlueprintOutput, InterviewOutput } from './handlers/architect.js'
