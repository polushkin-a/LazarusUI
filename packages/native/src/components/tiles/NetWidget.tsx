import { useRef } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'

/** One direction of the link: its reading already scaled to `unit` ("12.4" MB/s). */
export interface NetRate {
  value: number | null
  unit: string
  digits: number
}

export interface NetWidgetProps {
  t: Theme
  box: WidgetBox
  label: string
  down: NetRate
  up: NetRate
}

/**
 * Network traffic tile: download and upload on one face, each row an arrow + value + unit (download in
 * --primary, upload in --tertiary). 1 wide stacks a small label over two compact rows; 2×1 puts the label
 * top-left and the rows right-aligned under it (like ValueWidget 2×1); 2×2+ draws both rows big. Like ValueWidget, the font fits the widest
 * reading the tile has shown, so a value crossing a digit doesn't resize it every tick.
 */
export function NetWidget({ t, box, label, down, up }: NetWidgetProps) {
  const cw = Math.round((box.width + 16) / 90)
  const ch = Math.round((box.height + 16) / 90)
  const text = (r: NetRate) => (r.value === null ? '—' : r.value.toFixed(r.digits))
  const widest = useRef(0)
  widest.current = Math.max(widest.current, text(down).length, text(up).length)
  const unitLen = Math.max(down.unit.length, up.unit.length)

  const narrow = cw <= 1
  const big = !narrow && ch >= 2
  const max = narrow ? 16 : big ? 40 : 22
  const uScale = 0.6
  const arrow = narrow ? 13 : big ? 26 : 16
  const pad = narrow ? 8 : big ? 16 : 12
  const padV = big ? 12 : 8
  const labelSize = narrow ? 12 : big ? 14 : 13
  // Largest size ≤ max at which arrow + value + unit fit the tile's width, and the label + both rows its
  // height (a one-cell-tall tile is as short as a 1×1, however wide).
  const em = widest.current * 0.58 + unitLen * 0.6 * uScale + 0.3
  const byWidth = (box.width - 2 * pad - arrow - 4) / em
  const byHeight = (box.height - 2 * padV - labelSize * 1.25 - 6) / 2.2
  const fs = Math.max(9, Math.floor(Math.min(max, byWidth, byHeight)))

  const row = (r: NetRate, dir: 'down' | 'up') => (
    <View key={dir} style={{ flexDirection: 'row', alignItems: 'center', gap: narrow ? 2 : 4 }}>
      <Icon
        name={dir === 'down' ? 'arrow_downward' : 'arrow_upward'}
        size={Math.min(arrow, fs + 3)}
        color={dir === 'down' ? t.primary : t.tertiary}
      />
      <Text
        numberOfLines={1}
        style={{
          fontFamily: FONT.monoBold,
          fontSize: fs,
          fontWeight: '700',
          lineHeight: fs * 1.1,
          color: t.on,
          letterSpacing: -0.05 * fs,
          // the clipped (one-line) value ends inside its last glyph without this: give the tracking back
          paddingRight: Math.ceil(0.05 * fs),
        }}
      >
        {text(r)}
        {r.unit ? (
          <Text
            style={{ fontSize: fs * uScale, fontWeight: '600', letterSpacing: 0, color: t.onVar }}
          >{` ${r.unit}`}</Text>
        ) : null}
      </Text>
    </View>
  )

  return (
    <Tile t={t} style={box}>
      <View
        style={{
          flex: 1,
          paddingVertical: padV,
          paddingHorizontal: pad,
          justifyContent: big ? 'space-between' : 'center',
          alignItems: narrow ? 'center' : 'stretch',
          gap: narrow ? 3 : 4,
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            fontFamily: big ? FONT.uiBold : FONT.uiMed,
            fontSize: labelSize,
            fontWeight: big ? '700' : '600',
            color: t.on,
          }}
        >
          {label}
        </Text>
        <View style={{ gap: big ? 6 : 1, alignItems: narrow || big ? 'flex-start' : 'flex-end' }}>
          {row(down, 'down')}
          {row(up, 'up')}
        </View>
      </View>
    </Tile>
  )
}
