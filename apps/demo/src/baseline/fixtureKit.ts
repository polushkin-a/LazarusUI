// The fixtures' registry: each tile at its footprints, by id `<name>@<w>x<h>`.
import type { ReactNode } from 'react'
import type { Theme } from '@lazarus-ui/native'

export interface Fixture {
  id: string
  w: number
  h: number
  el: (t: Theme, b: { width: number; height: number }) => ReactNode
}
export type Size = [number, number]
export const S = (...s: string[]): Size[] => s.map((x) => x.split('x').map(Number) as Size)
export const out: Fixture[] = []
export const add = (name: string, sizes: Size[], el: Fixture['el']) => {
  for (const [w, h] of sizes) out.push({ id: `${name}@${w}x${h}`, w, h, el })
}
