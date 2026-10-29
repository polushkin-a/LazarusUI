import { View, Text } from 'react-native'
import { Icon } from '../../icons/Icon'
import type { Theme } from '../../theme'
import { FONT } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'

export interface LyricsProps {
  t: Theme
  box: WidgetBox
  track: string
  artist: string
  /** All lyric lines; empty → the "no lyrics" state. */
  lines: string[]
  /** Index of the current (emphasized) line. */
  idx: number
  /** Position in seconds, shown in the header. */
  pos?: number
  /** The text is still being fetched — reads "Loading lyrics…" instead of "No lyrics". */
  loading?: boolean
}

const MONO = 'GeistMono_700Bold'
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`
// Fade the top and bottom edges so lines scroll in/out softly (web mask; native shows a hard edge).
const FADE = {
  maskImage: 'linear-gradient(180deg,transparent 0,#000 18%,#000 82%,transparent)',
  WebkitMaskImage: 'linear-gradient(180deg,transparent 0,#000 18%,#000 82%,transparent)',
}

/**
 * Spotify "Lyrics" tile (read-only, synced): a header line, then a window of lyric lines centred on the
 * current one, which is shown large and bold while its neighbours dim. ~1 line at 2×2, 3 at 4×2, 5 at 4×3+.
 */
export function LyricsWidget({ t, box, track, artist, lines, idx, pos, loading }: LyricsProps) {
  const cw = box ? Math.round((box.width + 16) / 90) : 4
  const ch = box ? Math.round((box.height + 16) / 90) : 3
  const tall = ch >= 3
  const n = tall ? 5 : ch === 2 && cw >= 4 ? 3 : 1
  const half = Math.floor(n / 2)
  const big = cw >= 4 && tall ? 24 : cw >= 4 ? 19 : 17
  const pad = tall ? { paddingVertical: 14, paddingHorizontal: 18 } : { paddingVertical: 12, paddingHorizontal: 16 }
  const gap = tall ? 10 : 6

  if (!lines.length) {
    return (
      <Tile t={t} style={box}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Icon name="lyrics" size={28} color={t.onVar} />
          <Text style={{ fontSize: 13, fontWeight: '600', color: t.onVar }}>
            {loading ? 'Loading lyrics…' : 'No lyrics for this track'}
          </Text>
        </View>
      </Tile>
    )
  }

  const window: { text: string; fs: number; fw: '800' | '600'; fg: string }[] = []
  for (let k = -half; k <= half; k++) {
    const j = idx + k
    if (j < 0 || j >= lines.length) {
      window.push({ text: ' ', fs: 14, fw: '600', fg: 'transparent' })
      continue
    }
    window.push(
      k === 0
        ? { text: lines[j], fs: big, fw: '800', fg: t.on }
        : { text: lines[j], fs: Math.round(big * 0.72), fw: '600', fg: t.onVar },
    )
  }

  return (
    <Tile t={t} style={box}>
      <View style={{ flex: 1, flexDirection: 'column', gap: 8, overflow: 'hidden', ...pad }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <Icon name="lyrics" size={18} color={t.ok} />
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: t.onVar }}>
            {track} · {artist}
          </Text>
          {pos != null ? <Text style={{ fontFamily: MONO, fontSize: 11, color: t.onVar }}>{fmt(pos)}</Text> : null}
        </View>
        <View style={{ flex: 1, justifyContent: 'center', gap, ...(FADE as object) }}>
          {window.map((l, i) => (
            <Text
              key={i}
              // The current line may wrap (canon: up to three lines at 2×2); neighbours stay one line.
              numberOfLines={l.fw === '800' ? 3 : 1}
              style={{
                fontFamily: l.fw === '800' ? FONT.uiBold : FONT.ui,
                fontSize: l.fs,
                fontWeight: l.fw,
                letterSpacing: -0.3,
                lineHeight: l.fs * 1.25,
                color: l.fg,
              }}
            >
              {l.text}
            </Text>
          ))}
        </View>
      </View>
    </Tile>
  )
}
