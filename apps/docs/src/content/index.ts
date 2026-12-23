import { ACCORDION, ALERT, AVATAR, CARD, LINK } from './basics'
import { GRID } from './grid'
import { INPUTS } from './inputs'
import { FEEDBACK, NAVIGATION } from './navfeedback'
import { SELECTION } from './selection'
import { MORE } from './more'
import { LAYOUT, SURFACES } from './surfaces'
import type { DocPage, Group } from './types'

export type { Demo, DocPage, Group } from './types'

/** Every component page, in sidebar order. */
export const PAGES: DocPage[] = [
  ...LAYOUT,
  ...INPUTS,
  ...SELECTION,
  ...NAVIGATION,
  LINK,
  ...FEEDBACK,
  ALERT,
  CARD,
  ACCORDION,
  ...SURFACES,
  AVATAR,
  ...MORE,
  ...GRID,
]
export const GROUPS: Group[] = [
  'Layout',
  'Inputs',
  'Selection',
  'Navigation',
  'Feedback',
  'Surfaces',
  'Data display',
  'Grid',
]
export const pageBySlug = (slug: string) => PAGES.find((p) => p.slug === slug)
