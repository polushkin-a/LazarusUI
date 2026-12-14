// The tile gallery's settings model: every tile type lists its settings as fields (a text, a number, a switch, a
// choice), each with its demo default. The gallery draws an editor per field and hands the values to the tile's
// renderer. Pure: the tests drive it without a renderer.
import type { ReactNode } from 'react'
import { spanPx } from '@lazarus-ui/core'
import type { Theme } from '@lazarus-ui/native'

export type Value = string | number | boolean
export type Values = Record<string, Value>

interface Base {
  key: string
  label: string
  /** Shown only when this other switch is on (a threshold under "Alerts"). */
  when?: string
}
export type Field =
  | (Base & { type: 'text'; def: string })
  | (Base & { type: 'num'; def: number; min: number; max: number; step?: number })
  | (Base & { type: 'bool'; def: boolean })
  | (Base & { type: 'pick'; def: string; options: readonly string[] })

export const text = (key: string, label: string, def: string, when?: string): Field => ({
  type: 'text',
  key,
  label,
  def,
  when,
})
export const num = (
  key: string,
  label: string,
  def: number,
  min: number,
  max: number,
  step = 1,
  when?: string,
): Field => ({
  type: 'num',
  key,
  label,
  def,
  min,
  max,
  step,
  when,
})
export const bool = (key: string, label: string, def: boolean, when?: string): Field => ({
  type: 'bool',
  key,
  label,
  def,
  when,
})
export const pick = (
  key: string,
  label: string,
  options: readonly string[],
  def = options[0],
  when?: string,
): Field => ({
  type: 'pick',
  key,
  label,
  def,
  options,
  when,
})

/** What a tile's renderer gets: the theme, the tile's box at the chosen cell, its footprint and its settings. */
export interface RenderArgs {
  t: Theme
  box: { width: number; height: number }
  cell: number
  w: number
  h: number
  v: Values
}

/** One tile type of the gallery. */
export interface Entry {
  id: string
  /** The demo's name for the type. */
  name: string
  group: Group
  icon: string
  /** The footprint it opens at, in cells. */
  size: readonly [number, number]
  fields: Field[]
  render: (a: RenderArgs) => ReactNode
}

export const GROUPS = ['Metrics', 'Actions', 'Spotify', 'Discord', 'Steam', 'Wave Link', 'Weather', 'System'] as const
export type Group = (typeof GROUPS)[number]

/** The fields' defaults. */
export const defaultsOf = (fields: Field[]): Values => Object.fromEntries(fields.map((f) => [f.key, f.def]))

/** A raw value made valid for its field: a number clamped and snapped to the step, a choice from the list. */
export function coerce(f: Field, raw: Value): Value {
  switch (f.type) {
    case 'text':
      return String(raw)
    case 'bool':
      return raw === true || raw === 'true'
    case 'pick':
      return f.options.includes(String(raw)) ? String(raw) : f.def
    case 'num': {
      const n = typeof raw === 'number' ? raw : Number.parseFloat(String(raw))
      if (!Number.isFinite(n)) return f.def
      const step = f.step ?? 1
      const snapped = Math.round((n - f.min) / step) * step + f.min
      return Math.min(f.max, Math.max(f.min, Number(snapped.toFixed(6))))
    }
  }
}

/** The fields shown with these values: a field under a switch only while it's on. */
export const visible = (fields: Field[], v: Values) => fields.filter((f) => !f.when || v[f.when] === true)

/** Typed reads of a value set. */
export const str = (v: Values, k: string) => String(v[k] ?? '')
export const n = (v: Values, k: string) => Number(v[k] ?? 0)
export const on = (v: Values, k: string) => v[k] === true
/** A text field's empty value as "none". */
export const opt = (v: Values, k: string) => str(v, k) || undefined
/** A comma-separated text field as a list. */
export const list = (v: Values, k: string) =>
  str(v, k)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export const MIN_CELLS = 1
export const MAX_CELLS = 8
export const clampCells = (c: number) => Math.min(MAX_CELLS, Math.max(MIN_CELLS, Math.round(c)))

/** A tile's box at a cell size. */
export const boxFor = (w: number, h: number, cell: number) => ({ width: spanPx(w, cell), height: spanPx(h, cell) })

/** A deterministic wavy series of `count` points around `base` (a reading's recent window). */
export const series = (count: number, base: number, amp: number) =>
  Array.from({ length: Math.max(0, Math.round(count)) }, (_, i) =>
    Number((base + amp * (Math.sin(i * 0.45) * 0.8 + Math.sin(i * 1.9) * 0.25)).toFixed(3)),
  )

/** The footprints the "every size" strip shows. */
export const STRIP: readonly (readonly [number, number])[] = [
  [1, 1],
  [2, 1],
  [1, 2],
  [2, 2],
  [4, 1],
  [4, 2],
  [2, 4],
  [4, 4],
]
