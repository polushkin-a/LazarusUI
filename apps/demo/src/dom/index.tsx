// Native build: there is no DOM on a phone, so every React DOM demo is a stub here. The web build resolves
// ./index.web.tsx (Metro picks the `.web` file) with the real @unspoken/vessel-ui renderers.
import type { ReactNode } from 'react'
import type { Theme } from '@unspoken/vessel-ui-native'
import type { GridSettings } from '../gridDemo'

export const DOM_AVAILABLE = false
const none = () => null

export function DomScope(_: { t: Theme; children: ReactNode }) {
  return null
}
export const StatesDom: (p: { t: Theme }) => ReactNode = none
export const GridDom: (p: { t: Theme; s: GridSettings }) => ReactNode = none
export const DOM_SPECS: Record<string, () => ReactNode> = {}
export const IconsDom: () => ReactNode = none
export const TokensDom: (p: { t: Theme }) => ReactNode = none
