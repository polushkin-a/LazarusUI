import { useRef } from 'react'
import { Text, View } from 'react-native'
import Svg, { Polyline } from 'react-native-svg'
import { FONT, level, zone, type Theme } from '@lazarus-ui/native'
import { Tile } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { SPARKLINE_HEIGHT, SPARKLINE_STROKE } from './Widget.constants'

interface SubLabel {
  label: string
  value: string | number | null
}

export interface ValueWidgetProps {
  t: Theme
  box: WidgetBox
  label: string
  value: number | null
  unit: string
  warn?: number
  crit?: number
  digits?: number
  /** Recent readings — the 2×2 tile draws them as a sparkline (and reads their max). */
  history?: number[]
  /** The 2×2 secondary row; defaults to the history's max ("max 66°"). FPS passes its 1% low; null = no row. */
  sub?: SubLabel | null
  /** Value tint when the metric is its own accent (fps below target). Defaults to neutral. */
  accent?: string
}

// The unit as it trails a compact secondary figure ("66°", "88%").
const shortUnit = (u: string) => (u === '°C' ? '°' : u === '%' ? '%' : '')

/**
 * Numeric value tile (canon isMetric / isFps), by footprint:
 *  · 1 wide (1×1, 1×2) — label (wraps to two lines) over a 24px value with its unit stacked underneath;
 *  · 2×1 — label top-left, a 36px value right-aligned under it, both centred in the tile;
 *  · 2×2+ — label, a big left-aligned value, a sparkline of the recent readings, and a secondary row.
 * A value's font steps down to fit the tile's width so long readings never clip.
 */
export function ValueWidget({
  t,
  box,
  label,
  value,
  unit,
  warn = Infinity,
  crit = Infinity,
  digits = 0,
  history,
  sub,
  accent,
}: ValueWidgetProps) {
  const lv = value === null ? 0 : level(value, warn, crit)
  const isCrit = lv === 2
  const color = accent ?? (lv > 0 && value !== null ? zone(t, value, warn, crit) : t.on)
  const display = value === null ? '—' : value.toFixed(digits)
  const tint = isCrit ? t.critC : undefined

  const cw = Math.round((box.width + 16) / 90)
  const ch = Math.round((box.height + 16) / 90)
  // Fit for the widest reading this tile has shown, not the current one: a live value crossing a digit
  // (99 → 100 FPS) would otherwise resize the number on every tick around the boundary. It only ever steps
  // down once, when a wider value first arrives.
  const widest = useRef(0)
  widest.current = Math.max(widest.current, display.length)
  const chars = widest.current
  /** The largest size ≤ `max` at which value + unit (unit at `uScale`) fit `avail` px. The unit inherits the mono
   * face (0.6 em a glyph, its leading space too) and the number's box gets its tracking back (`num` paddingRight,
   * 0.07 em): leaving those out under-measured "28.6 ms" and the 2×2 clipped it to "28.6…". */
  const fit = (max: number, avail: number, uScale: number, space = false) => {
    const em = chars * 0.58 + 0.07 + (unit ? (unit.length + (space ? 1 : 0)) * 0.6 * uScale : 0)
    return Math.max(14, Math.min(max, Math.floor(avail / Math.max(1, em))))
  }
  const num = (fs: number, ls = -0.06) => ({
    fontFamily: FONT.monoBold,
    fontSize: fs,
    fontWeight: '700' as const,
    letterSpacing: ls * fs,
    lineHeight: fs,
    // The negative tracking ends the text box short of the last glyph; a one-line (clipping) value with no unit
    // after it (FPS) would lose that glyph's right edge, so give the box the tracking back.
    paddingRight: Math.ceil(-ls * fs),
    color,
  })
  const unitStyle = (fs: number) => ({ fontSize: fs, fontWeight: '600' as const, letterSpacing: 0, color: t.onVar })

  // ── 1 wide: label over value, unit stacked under the number ──
  if (cw <= 1) {
    const fs = Math.min(24, Math.floor((box.width - 12) / Math.max(1, chars * 0.58)))
    return (
      <Tile t={t} tint={tint} style={box}>
        <View
          style={{
            flex: 1,
            paddingVertical: 10,
            paddingHorizontal: 6,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          <Text
            numberOfLines={2}
            style={{
              fontFamily: FONT.uiMed,
              fontSize: 12.5,
              fontWeight: '600',
              lineHeight: 14.4,
              textAlign: 'center',
              color: t.on,
            }}
          >
            {label}
          </Text>
          <View style={{ alignItems: 'center' }}>
            <Text style={num(fs)}>{display}</Text>
            {unit ? <Text style={[unitStyle(12), { marginTop: 3 }]}>{unit}</Text> : null}
          </View>
        </View>
      </Tile>
    )
  }

  // ── 2×1 (and other wide-short): label top-left, value right, centred together ──
  if (ch <= 1) {
    const fs = fit(cw === 2 ? 36 : 42, box.width - 28, 0.55)
    return (
      <Tile t={t} tint={tint} style={box}>
        <View
          style={{
            flex: 1,
            paddingVertical: 10,
            paddingHorizontal: 14,
            justifyContent: 'center',
            alignItems: 'flex-end',
            gap: 4,
          }}
        >
          <Text
            numberOfLines={1}
            style={{ alignSelf: 'flex-start', fontFamily: FONT.uiMed, fontSize: 13, fontWeight: '600', color: t.on }}
          >
            {label}
          </Text>
          <Text numberOfLines={1} style={num(fs)}>
            {display}
            {unit ? <Text style={unitStyle(fs * 0.55)}>{unit}</Text> : null}
          </Text>
        </View>
      </Tile>
    )
  }

  // ── 2×2+: label, big value, sparkline, secondary row ──
  const fs = fit(60, box.width - 32, 0.38, true)
  const trend = history && history.length > 1 ? history : null
  const max = trend ? Math.max(...trend) : null
  // The secondary row: the caller's (FPS's 1% low), else the window's max — "max —" with no reading.
  const second =
    sub === null
      ? null
      : (sub ??
        (max !== null
          ? { label: 'max', value: `${max.toFixed(digits)}${shortUnit(unit)}` }
          : value === null
            ? { label: 'max', value: null }
            : null))
  return (
    <Tile t={t} tint={tint} style={box}>
      <View style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 16 }}>
        <Text numberOfLines={1} style={{ fontFamily: FONT.uiBold, fontSize: 14, fontWeight: '700', color: t.on }}>
          {label}
        </Text>
        <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', alignItems: 'center' }}>
          <Text numberOfLines={1} style={num(fs, -0.07)}>
            {display}
            {unit ? <Text style={unitStyle(fs * 0.38)}>{` ${unit}`}</Text> : null}
          </Text>
        </View>
        {trend ? (
          <Svg
            viewBox={`0 0 100 ${SPARKLINE_HEIGHT}`}
            preserveAspectRatio="none"
            width="100%"
            height={SPARKLINE_HEIGHT}
          >
            <Polyline
              points={sparkPoints(trend)}
              fill="none"
              stroke={t.primary}
              strokeWidth={SPARKLINE_STROKE}
              strokeLinejoin="round"
              {...({ vectorEffect: 'non-scaling-stroke' } as object)}
            />
          </Svg>
        ) : null}
        {second ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
            <Text style={{ fontFamily: FONT.uiMed, fontSize: 12, fontWeight: '600', color: t.onVar }}>
              {second.label}
            </Text>
            <Text style={{ fontFamily: FONT.monoBold, fontSize: 14, fontWeight: '700', color: t.on }}>
              {second.value === null ? '—' : second.value}
            </Text>
          </View>
        ) : null}
      </View>
    </Tile>
  )
}

/** Normalised polyline (min..max over the 20px band, 2px pad top and bottom). */
function sparkPoints(data: number[]): string {
  const lo = Math.min(...data)
  const hi = Math.max(...data)
  const range = hi - lo || 1
  const H = SPARKLINE_HEIGHT
  return data
    .map((v, i) => `${((i / (data.length - 1)) * 100).toFixed(1)},${(H - 2 - ((v - lo) / range) * (H - 4)).toFixed(1)}`)
    .join(' ')
}
