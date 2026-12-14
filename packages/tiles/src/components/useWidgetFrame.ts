import { useTileScale } from '@lazarus-ui/native'
import { type Frame, frameTile, type Kind } from '../engine'
import { useTileText } from './text'
import type { WidgetBox } from './tiles/helpers'

/** A kind laid out for a tile's box, with the app's words and the tile's own scale. */
export function useWidgetFrame<D>(kind: Kind<D>, box: WidgetBox, d: D, cell = 74): Frame {
  const scale = useTileScale()
  const text = useTileText()
  return frameTile(kind, box.width, box.height, { cell, scale, text, d })
}
