import Svg, { Circle } from 'react-native-svg'
import { Text, View } from 'react-native'
import { FONT, level, zone, zoneFill, type Theme } from '@lazarus-ui/native'
import { Tile } from '@lazarus-ui/native'
import { fraction, whole, type WidgetBox } from './helpers'

export interface SpeedometerWidgetProps {
  t: Theme
  box: WidgetBox
  label: string
  value: number | null
  max?: number
  /** Where the arc starts (default 0). */
  min?: number
  warn?: number
  crit?: number
  unit?: string
  textColor?: string
}

/** 270° of an r=42 circle (viewBox 100) = 0.75 · 2π · 42 ≈ 197.9 — the canon arc length. */
const ARC_FULL = 197.9

/**
 * Radial gauge (canon isGauge): a 270° arc opening at the bottom, the value (and its unit) centred inside with
 * the label under it. Wide-short tiles (2×1 / 3×1) run inline: a 54px arc beside value-over-label. The arc
 * takes the status colour as the value crosses warn / crit; a crit tile sits on --crit-c.
 */
export function SpeedometerWidget({
  t,
  box,
  label,
  value,
  max = 100,
  min = 0,
  warn = 75,
  crit = 85,
  unit = '',
  textColor,
}: SpeedometerWidgetProps) {
  // With no reading the value arc has zero length — its round cap leaves the canon's start dot.
  const arcColor = value === null ? t.primary : zoneFill(t, value, warn, crit)
  const lv = value === null ? 0 : level(value, warn, crit)
  const alert = lv === 2
  const statusColor = value === null ? t.onVar : zone(t, value, warn, crit)
  const valueColor = textColor ?? (lv === 0 ? t.on : statusColor)
  const sweep = value === null ? 0 : fraction(value, min, max) * ARC_FULL
  const display = value === null ? '—' : whole(value)
  const ch = Math.round((box.height + 16) / 90)

  const arc = (size: number, stroke: number) => (
    <Svg viewBox="0 0 100 100" width={size} height={size} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Circle
        cx="50"
        cy="50"
        r="42"
        fill="none"
        stroke={t.track}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${ARC_FULL} 999`}
        transform="rotate(135 50 50)"
      />
      <Circle
        cx="50"
        cy="50"
        r="42"
        fill="none"
        stroke={arcColor}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${sweep} 999`}
        transform="rotate(135 50 50)"
      />
    </Svg>
  )
  const valueText = (fs: number, unitScale: number) => (
    <Text
      style={{
        fontFamily: FONT.monoBold,
        fontSize: fs,
        fontWeight: '700',
        letterSpacing: -0.06 * fs,
        lineHeight: fs,
        color: valueColor,
      }}
    >
      {display}
      {unit ? (
        <Text style={{ fontSize: fs * unitScale, fontWeight: '600', letterSpacing: 0, color: t.onVar }}>{unit}</Text>
      ) : null}
    </Text>
  )

  // Wide-short: arc beside the reading. The reading column reserves the width of the widest value (the max), so
  // the centred arc + text group doesn't slide sideways as the reading gains a digit.
  if (ch <= 1) {
    const digits = Math.max(String(display).length, String(whole(max)).length)
    const valueW = Math.ceil(digits * 0.58 * 24 + unit.length * 0.6 * 12)
    return (
      <Tile t={t} tint={alert ? t.critC : undefined} style={box}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <View style={{ width: 54, height: 54 }}>{arc(54, 11)}</View>
          <View style={{ minWidth: Math.min(valueW, box.width - 96), gap: 3 }}>
            {valueText(24, 0.5)}
            <Text numberOfLines={1} style={{ fontFamily: FONT.uiMed, fontSize: 13, fontWeight: '600', color: t.on }}>
              {label}
            </Text>
          </View>
        </View>
      </Tile>
    )
  }

  // 2×2 and up: the arc fills the short side (less a 12px margin each side); the reading sits inside it.
  const d = Math.min(box.width, box.height) - 24
  const stroke = d > 200 ? 8 : 10
  const labelSize = Math.round(Math.min(22, Math.max(13, 13 + (d - 140) * 0.078)))
  return (
    <Tile t={t} tint={alert ? t.critC : undefined} style={box}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: d, height: d }}>
          {arc(d, stroke)}
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            {valueText(Math.round(d * 0.3), 0.45)}
            <Text
              numberOfLines={1}
              style={{ fontFamily: FONT.uiMed, fontSize: labelSize, fontWeight: '600', color: t.onVar }}
            >
              {label}
            </Text>
          </View>
        </View>
      </View>
    </Tile>
  )
}
