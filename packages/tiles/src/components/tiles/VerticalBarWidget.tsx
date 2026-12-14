import styled from 'styled-components/native'
import { level, zone, zoneFill, type Theme } from '@lazarus-ui/native'
import { fraction, whole, type WidgetBox } from './helpers'
import { markAt } from './BarWidget'

export interface VerticalBarWidgetProps {
  t: Theme
  box: WidgetBox
  label: string
  value: number | null
  max?: number
  /** The empty end of the track (default 0). */
  min?: number
  warn?: number
  crit?: number
  unit?: string
  /** A detent: true = at 90 % (load/usage metrics), a number = at that value. */
  mark?: boolean | number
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
  min = 0,
  warn = 90,
  crit = Infinity,
  unit = '%',
  mark = false,
}: VerticalBarWidgetProps) {
  const lv = value === null ? 0 : level(value, warn, crit)
  const valueColor = value === null || lv === 0 ? t.on : zone(t, value, warn, crit)
  const fillColor = value === null ? t.track : zoneFill(t, value, warn, crit)
  const pct = value === null ? 0 : fraction(value, min, max)
  const alert = lv === 2
  const markPct = markAt(mark, max, min)

  return (
    <StyledTile t={t} tint={alert ? t.critC : undefined} style={box}>
      <LabelText numberOfLines={2} $bold $size={12} $color={t.on} style={{ textAlign: 'center', paddingHorizontal: 4 }}>
        {label}
      </LabelText>
      <BarTrack $bgColor={t.track}>
        <BarFill $pct={pct * 100} $bgColor={fillColor} />
        {markPct !== null ? <BarNotch $bottomPct={markPct} style={{ backgroundColor: `${t.on}73` }} /> : null}
      </BarTrack>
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
