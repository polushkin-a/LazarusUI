import type { Theme } from '@lazarus-ui/native'
import { FEED_TILE, type FeedData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export type { FeedItem } from '../../engine'

/** `now`: the clock the ages count from (default: the current time; fixtures and tests pin it). */
export interface FeedProps extends FeedData {
  t: Theme
  box: WidgetBox
  /** Tap: authorize when `needsAuth`, else e.g. mark the feed read. */
  onPress?: () => void
}

/**
 * A read-only in-tile feed (canon isFeed): notifications / messages, newest first, with an "N new" pill until the tile
 * is tapped. While the source isn't authorized (`needsAuth`) the tile is a tap-to-authorize state.
 */
export function Feed({ t, box, onPress, ...d }: FeedProps) {
  const frame = useWidgetFrame(FEED_TILE, box, { ...d, now: d.now ?? Date.now() })
  return <SizedTile t={t} box={box} frame={frame} onTap={onPress ? () => onPress() : undefined} />
}
