import { ACCORDION, ALERT, AVATAR, CARD, LINK } from './basics'
import { CONTEXT_MENU, DRAWER, MENU_BUTTON, POPOVER, TOAST_REGION } from './overlays'
import { PAGINATION, TABLE } from './data'
import { GRID } from './grid'
import { INPUTS } from './inputs'
import { FEEDBACK, NAVIGATION } from './navfeedback'
import {
  CALENDAR,
  COMBOBOX,
  DATE_PICKER,
  DATE_RANGE_PICKER,
  NUMBER_FIELD,
  RANGE_CALENDAR,
  RANGE_SLIDER,
  TIME_PICKER,
} from './pickers'
import { SELECTION } from './selection'
import { MORE } from './more'
import { LAYOUT, SURFACES } from './surfaces'
import type { DocPage, Group } from './types'

export type { Demo, DocPage, Group } from './types'

/** Every component page, in sidebar order. */
export const PAGES: DocPage[] = [
  ...LAYOUT,
  ...INPUTS,
  NUMBER_FIELD,
  DATE_PICKER,
  DATE_RANGE_PICKER,
  TIME_PICKER,
  CALENDAR,
  RANGE_CALENDAR,
  ...SELECTION,
  COMBOBOX,
  RANGE_SLIDER,
  ...NAVIGATION,
  LINK,
  PAGINATION,
  ...FEEDBACK,
  TOAST_REGION,
  ALERT,
  CARD,
  ACCORDION,
  ...SURFACES,
  POPOVER,
  MENU_BUTTON,
  CONTEXT_MENU,
  DRAWER,
  AVATAR,
  TABLE,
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
