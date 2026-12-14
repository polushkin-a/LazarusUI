import type { Entry } from '../schema'
import { ACTIONS } from './actions'
import { DISCORD } from './discord'
import { MEDIA } from './media'
import { METRICS } from './metrics'
import { STEAM } from './steam'
import { SYSTEM } from './system'
import { WAVE } from './wave'

/** Every tile type of the gallery, in the order of its groups. */
export const ENTRIES: Entry[] = [...METRICS, ...ACTIONS, ...MEDIA, ...DISCORD, ...STEAM, ...WAVE, ...SYSTEM]
