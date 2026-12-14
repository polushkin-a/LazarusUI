// Visual-regression fixtures: every tile at its footprints and states, with fixed props. `?baseline` renders them on
// one page (Baseline.tsx); a Playwright script shoots each one so a refactor can be compared pixel by pixel.
import './fixturesCore'
import './fixturesApps'
import { out } from './fixtureKit'

export type { Fixture } from './fixtureKit'
export const FIXTURES = out
