// The gallery's state: the tile type picked, its footprint and cell, the text mode, and every type's settings (kept
// while you look at another type). Pure: a reducer over the entries it's given.
import { clampCells, coerce, defaultsOf, type Entry, type Field, type Value, type Values } from './schema'
import { TEXT_MODES, type TextMode } from './texts'

export interface GalleryState {
  id: string
  w: number
  h: number
  cell: number
  text: TextMode
  /** Also draw the type at every common footprint. */
  strip: boolean
  values: Record<string, Values>
}

export type GalleryAction =
  | { type: 'pick'; entry: Entry }
  | { type: 'size'; w?: number; h?: number }
  | { type: 'cell'; cell: number }
  | { type: 'text'; mode: string }
  | { type: 'strip'; on: boolean }
  | { type: 'set'; field: Field; value: Value }
  | { type: 'reset'; entry: Entry }

export const MIN_CELL = 48
export const MAX_CELL = 128
export const clampCell = (c: number) => Math.min(MAX_CELL, Math.max(MIN_CELL, Math.round(c)))

/** The gallery opening on `entry`. */
export const initial = (entry: Entry): GalleryState => ({
  id: entry.id,
  w: entry.size[0],
  h: entry.size[1],
  cell: 74,
  text: 'English',
  strip: false,
  values: { [entry.id]: defaultsOf(entry.fields) },
})

/** The settings of the picked type (its defaults until one is changed). */
export const valuesOf = (s: GalleryState, entry: Entry): Values => ({
  ...defaultsOf(entry.fields),
  ...s.values[entry.id],
})

export function reduce(s: GalleryState, a: GalleryAction): GalleryState {
  switch (a.type) {
    case 'pick':
      if (a.entry.id === s.id) return s
      return {
        ...s,
        id: a.entry.id,
        w: a.entry.size[0],
        h: a.entry.size[1],
        values: { ...s.values, [a.entry.id]: s.values[a.entry.id] ?? defaultsOf(a.entry.fields) },
      }
    case 'size':
      return { ...s, w: clampCells(a.w ?? s.w), h: clampCells(a.h ?? s.h) }
    case 'cell':
      return { ...s, cell: clampCell(a.cell) }
    case 'text':
      return (TEXT_MODES as readonly string[]).includes(a.mode) ? { ...s, text: a.mode as TextMode } : s
    case 'strip':
      return { ...s, strip: a.on }
    case 'set':
      return {
        ...s,
        values: { ...s.values, [s.id]: { ...s.values[s.id], [a.field.key]: coerce(a.field, a.value) } },
      }
    case 'reset':
      return {
        ...s,
        w: a.entry.size[0],
        h: a.entry.size[1],
        values: { ...s.values, [a.entry.id]: defaultsOf(a.entry.fields) },
      }
  }
}
