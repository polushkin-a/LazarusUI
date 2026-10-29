import { Image, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { Art } from './nowPlayingParts'

export interface QueueItem {
  title: string
  artist?: string
  /** Cover image uri; the gradient placeholder without one. */
  cover?: string
}

export interface QueueProps {
  t: Theme
  box: WidgetBox
  /** What plays next, in order. */
  items: QueueItem[]
  /** Still fetching — reads "Loading…" instead of "Queue is empty". */
  loading?: boolean
}

const PAD = 12
const GAP = 10
const HEAD = 24 // the "Up next" header row with its gap
const ROW = 42 // a list row's cover
const TEXT = 36 // a card's title + artist under its cover

function Cover({ t, uri, size, radius }: { t: Theme; uri?: string; size: number; radius: number }) {
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius }} />
  return <Art t={t} size={size} radius={radius} />
}

/**
 * Spotify "Queue": what plays next, each with its cover, title and artist, under an "Up next" header. Standing
 * (and up to nearly square, 4×3) it's a list — a row per song, as many as fit; lying down (4×2, 8×4) it's a strip
 * of covers with the name under each. Read-only (the Web API can't jump to a queued song). Smaller than 2×2 it's just the
 * next song's name.
 */
export function QueueWidget({ t, box, items, loading }: QueueProps) {
  const cw = Math.round((box.width + 16) / 90)
  const ch = Math.round((box.height + 16) / 90)
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: HEAD - 8 }}>
      <Icon name="queue_music" size={16} color={t.onVar} />
      <Text style={{ fontSize: 12, fontWeight: '600', color: t.onVar }}>Up next</Text>
    </View>
  )

  if (!items.length || cw < 2 || ch < 2) {
    const next = items[0]
    return (
      <Tile t={t} style={box}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10 }}>
          <Icon name="queue_music" size={cw < 2 || ch < 2 ? 22 : 28} color={t.onVar} />
          <Text numberOfLines={2} style={{ fontSize: 12.5, fontWeight: '600', color: t.onVar, textAlign: 'center' }}>
            {next ? next.title : loading ? 'Loading…' : 'Queue is empty'}
          </Text>
        </View>
      </Tile>
    )
  }

  // ── Lying down (at least twice as wide as tall): a strip of covers, as many as fill the width ──
  if (cw >= 2 * ch) {
    const tall = box.height - 2 * PAD - HEAD - TEXT
    const avail = box.width - 2 * PAD
    const fit = Math.max(1, Math.round((avail + GAP) / (tall + GAP)))
    const size = Math.floor(Math.min(tall, (avail - (fit - 1) * GAP) / fit))
    return (
      <Tile t={t} style={box}>
        <View style={{ flex: 1, padding: PAD, gap: 8 }}>
          {header}
          <View style={{ flexDirection: 'row', gap: GAP }}>
            {items.slice(0, fit).map((it, i) => (
              <View key={`${i}:${it.title}`} style={{ width: size }}>
                <Cover t={t} uri={it.cover} size={size} radius={12} />
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: FONT.uiBold, fontSize: 13, fontWeight: '700', color: t.on, marginTop: 5 }}
                >
                  {it.title}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 11.5, color: t.onVar }}>
                  {it.artist ?? ''}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </Tile>
    )
  }

  // ── Standing: a list ──
  const fit = Math.max(1, Math.floor((box.height - 2 * PAD - HEAD + GAP) / (ROW + GAP)))
  return (
    <Tile t={t} style={box}>
      <View style={{ flex: 1, padding: PAD, gap: 8 }}>
        {header}
        <View style={{ gap: GAP }}>
          {items.slice(0, fit).map((it, i) => (
            <View key={`${i}:${it.title}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Cover t={t} uri={it.cover} size={ROW} radius={8} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: FONT.uiBold, fontSize: 14, fontWeight: '700', color: t.on }}
                >
                  {it.title}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 12, color: t.onVar }}>
                  {it.artist ?? ''}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </Tile>
  )
}
