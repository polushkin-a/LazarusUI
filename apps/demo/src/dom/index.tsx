// Native build: there is no DOM on a phone, so every React DOM demo is a stub here. The web build resolves
// ./index.web.tsx (Metro picks the `.web` file) with the real @lazarus-ui/web renderers.
import type { ReactNode } from 'react'
import type { Theme } from '@lazarus-ui/native'

export const DOM_AVAILABLE = false
const none = () => null

export function DomScope(_: { t: Theme; children: ReactNode }) {
  return null
}
export const StatesDom: (p: { t: Theme }) => ReactNode = none
export const GridDom: (p: { t: Theme }) => ReactNode = none
export const DOM_SPECS: Record<string, () => ReactNode> = {}
export const DesignSpecimen: (p: { k: string }) => ReactNode = none
export const IconsDom: () => ReactNode = none
export const TokensDom: (p: { t: Theme }) => ReactNode = none
