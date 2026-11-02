import { View } from 'react-native'
import styled from 'styled-components/native'
import { level, zone, zoneFill, type Theme } from '../../theme'
import { whole, type WidgetBox } from './helpers'

export interface VerticalBarWidgetProps {
  t: Theme
  box: WidgetBox
  label: string
  value: number | null
  max?: number
  warn?: number
  crit?: number
  unit?: string
  /** Draw the 90% detent (load/usage metrics). */
  mark?: boolean
}

import { TileCol, LabelText, UnitText, ValueTextMono } from './Widget.styles'

// Canon isVbar: padding 12/0/10, centred column, gap 8 — label on top, bar, value, unit.
const StyledTile = styled(TileCol)`
  padding-horizontal: 0px;
  padding-top: 12px;
  padding-bottom: 10px;
  align-items: center;
  justify-content: center;
  gap: 8px;
`

const BarTrack = styled.View<{ $bgColor: string }>`
  flex: 1;
  width: 22px;
  border-radius: 11px;
  background-color: ${(props) => props.$bgColor};
`

const BarFill = styled.View<{ $pct: number; $bgColor: string }>`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: ${(props) => props.$pct}%;
  border-radius: 11px;
  background-color: ${(props) => props.$bgColor};
`

// Warn detent, overhanging the 22px column (canon left:-2/right:-2, bottom at the warn fraction).
const BarNotch = styled.View<{ $bottomPct: number }>`
  position: absolute;
  left: -2px;
  right: -2px;
  bottom: ${(props) => props.$bottomPct}%;
  height: 2px;
`

/** Vertical fill column (canon isVbar): centred label on top, a 22px rounded track, big mono value and
 *  unit below. Fill is primary at ok (zoneFill); value takes the green-free status colour. */
export function VerticalBarWidget({
  t,
  box,
  label,
  value,
  max = 100,
  warn = 90,
  crit = Infinity,
  unit = '%',
  mark = false,
}: VerticalBarWidgetProps) {
  const lv = value === null ? 0 : level(value, warn, crit)
  const valueColor = value === null || lv === 0 ? t.on : zone(t, value, warn, crit)
  const fillColor = value === null ? t.track : zoneFill(t, value, warn, crit)
  const pct = value === null ? 0 : Math.min(1, Math.max(0, value / max))
  const alert = lv === 2
  const track = (
    <BarTrack $bgColor={t.track}>
      <BarFill $pct={pct * 100} $bgColor={fillColor} />
      {mark ? <BarNotch $bottomPct={90} style={{ backgroundColor: `${t.on}73` }} /> : null}
    </BarTrack>
  )

  // 1×2 (what a 2×1 bar turns into): too short for label / bar / value / unit stacked — the value sits beside the
  // label on one line (like the soundboard's volume slider) and the bar takes the rest.
  if (box.height < box.width * 3) {
    const short = unit === '%' ? '%' : unit === '°C' ? '°' : ''
    return (
      <StyledTile t={t} tint={alert ? t.critC : undefined} style={box}>
        <View
          style={{
            alignSelf: 'stretch',
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 3,
            paddingHorizontal: 6,
          }}
        >
          {/* One column cell is narrow: the label may take two lines ("CPU / temp") beside the value. */}
          <LabelText numberOfLines={2} $bold $size={11} $color={t.on} style={{ flexShrink: 1, lineHeight: 13 }}>
            {label}
          </LabelText>
          <ValueTextMono $size={12} $lineHeight={13} $color={valueColor}>
            {value === null ? '—' : `${whole(value)}${short}`}
          </ValueTextMono>
        </View>
        {track}
      </StyledTile>
    )
  }

  return (
    <StyledTile t={t} tint={alert ? t.critC : undefined} style={box}>
      <LabelText numberOfLines={2} $bold $size={12} $color={t.on} style={{ textAlign: 'center', paddingHorizontal: 4 }}>
        {label}
      </LabelText>
      {track}
      <ValueTextMono $size={20} $lineHeight={20} $color={valueColor}>
        {value === null ? '—' : whole(value)}
      </ValueTextMono>
      {unit ? (
        <UnitText $size={11} $color={t.onVar} style={{ marginTop: -5 }}>
          {unit}
        </UnitText>
      ) : null}
    </StyledTile>
  )
}
