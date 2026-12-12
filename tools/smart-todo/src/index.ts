import { defineTool } from '@onlydesk/tools-sdk'
import { manifest } from './manifest.js'
import { parseTodo } from './handlers/parse-todo.js'
import { brainDump } from './handlers/brain-dump.js'

export const smartTodoTool = defineTool({
  manifest,
  handlers: {
    'parse-todo': parseTodo,
    'brain-dump': brainDump,
  },
})

export { manifest }
export type { ParsedTodo, ParseTodoOutput } from './handlers/parse-todo.js'
export type { BrainDumpOutput, EisenhowerQuadrant, TriagedTask } from './handlers/brain-dump.js'
