import { Text, View } from 'react-native'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'

export interface ClockWidgetProps {
  t: Theme
  box: WidgetBox
  /** "21:41", or stacked "21\n41" (hours over minutes). The caller owns the time; the tile owns the type size. */
  time?: string
  /** 12-hour marker, drawn small after the time ("PM"); omit in 24-hour mode. */
  ampm?: string | null
  date?: string | null
}

// Canon isClock time sizes per footprint (with/without a date line where they differ).
const CANON: Record<string, number | [number, number]> = { '1x1': 22, '1x2': 34, '2x1': [38, 30], '2x2': 46, '4x2': 82 }

/** The time's font size: the canon value for this footprint, else fitted to the box like the canon ones. */
function timeSize(box: WidgetBox, time: string, ampm: boolean, date: boolean): number {
  const w = Math.round((box.width + 16) / 90)
  const h = Math.round((box.height + 16) / 90)
  const c = CANON[`${w}x${h}`]
  if (typeof c === 'number') return c
  if (c) return date ? c[1] : c[0]
  const lines = time.split('\n')
  // A one-digit hour ("9:41") is sized as two ("10:41"), so the type doesn't jump at 9:59 → 10:00.
  const chars = Math.max(...lines.map((l) => (l.includes(':') ? Math.max(l.length, 5) : l.length))) + (ampm ? 1.2 : 0)
  const fitW = (box.width - 16) / (chars * 0.56)
  const fitH = (box.height - 16 - (date ? 15 : 0)) / (lines.length * 1.09)
  return Math.round(Math.min(fitW, fitH) * 0.72)
}

/** Clock tile (canon isClock): a big mono time, optionally stacked, with an optional date line. */
export function ClockWidget({ t, box, time = '--:--', ampm = null, date = null }: ClockWidgetProps) {
  const fs = timeSize(box, time, !!ampm, !!date)
  return (
    <Tile t={t} style={box}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
        <Text
          style={{
            fontFamily: FONT.monoBold,
            fontSize: fs,
            fontWeight: '700',
            letterSpacing: -0.07 * fs,
            lineHeight: fs * 0.95,
            textAlign: 'center',
            color: t.on,
          }}
        >
          {time}
          {ampm ? <Text style={{ fontSize: fs * 0.38, letterSpacing: 0, color: t.onVar }}>{` ${ampm}`}</Text> : null}
        </Text>
        {date ? (
          <Text numberOfLines={1} style={{ fontFamily: FONT.uiMed, fontSize: 12, fontWeight: '600', color: t.onVar }}>
            {date}
          </Text>
        ) : null}
      </View>
    </Tile>
  )
}
