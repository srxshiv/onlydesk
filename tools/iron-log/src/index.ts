import { defineTool } from '@onlydesk/tools-sdk'
import { manifest } from './manifest.js'
import { oracle, parseWorkout } from './handlers/iron.js'

export const ironLogTool = defineTool({
  manifest,
  handlers: {
    'parse-workout': parseWorkout,
    oracle: oracle,
  },
})

export { manifest }
export type { IronSession, LoggedExercise, OracleOutput, ParseWorkoutOutput } from './handlers/iron.js'
