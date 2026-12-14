import { useId } from 'react'
import styled from 'styled-components/native'
import { View } from 'react-native'
import Svg, { Defs, LinearGradient as SvgGradient, Stop, Path, Line, Polyline } from 'react-native-svg'
import type { Theme } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { TileBase, LabelText, UnitText, ValueTextMono } from './Widget.styles'
import { MONO_BOLD } from './Widget.constants'

interface SubLabel {
  label: string
  value: string | number | null
}

export interface GraphWidgetProps {
  t: Theme
  box: WidgetBox
  label: string
  value: number | null
  history: number[]
  chartType?: 'line' | 'area'
  strokeColor?: string
  unit?: string
  budgetVal?: number
  digits?: number
  subLabels?: SubLabel[]
  /** A fixed value axis [min, max] (e.g. 0–100 %) instead of fitting the data. */
  range?: [number, number]
}

const VW = 100
const VH = 32
const GUTTER = 24 // left gutter the Y labels sit in

const GraphTile = styled(TileBase)`
  padding-horizontal: 16px;
  padding-vertical: 12px;
  flex-direction: column;
  align-items: stretch;
  justify-content: space-between;
  gap: 0;
`
const HeaderRow = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
`
const ChartArea = styled.View`
  flex: 1;
  margin-top: 8px;
  margin-bottom: 6px;
  min-height: 0px;
`
const StyledSvg = styled(Svg)`
  position: absolute;
  left: ${GUTTER}px;
  right: 0;
  top: 0;
  bottom: 0;
  overflow: visible;
`
// Y labels (canon: mono 10/600, centred on their gridline; the budget label in --warn 700).
const YLabel = styled.Text<{ $color: string; $bold?: boolean }>`
  position: absolute;
  left: 0;
  font-family: ${MONO_BOLD};
  font-size: 10px;
  line-height: 10px;
  font-weight: ${(p) => (p.$bold ? 700 : 600)};
  color: ${(p) => p.$color};
`
const SubLabelsRow = styled.View`
  flex-direction: row;
  justify-content: space-between;
`
const SubLabelText = styled.Text<{ $color: string }>`
  font-family: ${MONO_BOLD};
  font-size: 12px;
  font-weight: 600;
  color: ${(props) => props.$color};
`

/** The chart's value domain (canon isGraph): 15% headroom over the max and 15% under the min. With a budget
 * line it starts at 0 and leaves the budget at ~70% height, so the frame-time budget reads the same everywhere. */
function domain(data: number[], budget?: number, range?: [number, number]): [number, number] {
  if (range && range[1] > range[0]) return range
  if (budget !== undefined) return [0, Math.max(Math.max(...data) * 1.15, budget * 1.44)]
  const hi = Math.max(...data) * 1.15
  const lo = Math.min(...data) * 0.85
  return [lo, hi > lo ? hi : lo + 1]
}
const yOf = (v: number, [lo, hi]: [number, number]) => VH - ((v - lo) / (hi - lo)) * VH
/** An axis figure: the value's own precision, trailing zeros dropped ("24", "16.7", "3.14", "2"). */
const axis = (v: number, digits: number) => String(Number(v.toFixed(digits)))

/** Map a series to a polyline points string over the given domain. */
function polyPoints(data: number[], dom: [number, number]): string {
  if (data.length < 2) return ''
  return data.map((v, i) => `${((i / (data.length - 1)) * VW).toFixed(1)},${yOf(v, dom).toFixed(1)}`).join(' ')
}

/**
 * Time-series chart (canon isGraph): label + value on top; a thin primary trace between faint top/bottom
 * gridlines with the domain's bounds as Y labels; an optional dashed budget line; avg / max below (with the
 * unit once the tile is 4 wide). Strokes don't scale with the tile.
 */
export function GraphWidget({
  t,
  box,
  label,
  value,
  history,
  chartType = 'area',
  strokeColor,
  unit = '',
  budgetVal,
  digits = 0,
  subLabels = [],
  range,
}: GraphWidgetProps) {
  const stroke = strokeColor ?? t.primary
  const has = history.length > 1
  const dom = has ? domain(history, budgetVal, range) : (range ?? ([0, 1] as [number, number]))
  const pts = polyPoints(history, dom)
  const compact = !(box && box.height > 100)
  const wide = box ? Math.round((box.width + 16) / 90) >= 4 : false
  const budgetPct = budgetVal !== undefined && has ? (yOf(budgetVal, dom) / VH) * 100 : null

  const areaPath =
    chartType === 'area' && pts
      ? `M${pts.split(' ')[0]} ${pts
          .split(' ')
          .slice(1)
          .map((q) => `L${q}`)
          .join(' ')} L${VW},${VH} L0,${VH} Z`
      : ''
  // A url()-safe id: the label can hold spaces ("Frame time"), which broke `url(#…)` and painted the area black.
  const gradId = `lzg${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const display = value === null ? '—' : value.toFixed(digits)
  const ns = { vectorEffect: 'non-scaling-stroke' } as object

  return (
    <GraphTile t={t} style={box}>
      <HeaderRow>
        <LabelText $bold $size={14} $color={t.on} numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </LabelText>
        {/* canon: value 24 mono; unit 12/600 mono --on-var, untracked, 4px off the value */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <ValueTextMono $size={24} $color={t.on}>
            {display}
          </ValueTextMono>
          {unit ? (
            <UnitText $size={12} $color={t.onVar} style={{ fontFamily: MONO_BOLD, letterSpacing: 0, marginLeft: 4 }}>
              {unit}
            </UnitText>
          ) : null}
        </View>
      </HeaderRow>

      <ChartArea>
        {pts ? (
          <StyledSvg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" width="100%" height="100%">
            {areaPath ? (
              <>
                <Defs>
                  <SvgGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={stroke} stopOpacity={0.28} />
                    <Stop offset="1" stopColor={stroke} stopOpacity={0.01} />
                  </SvgGradient>
                </Defs>
                <Path d={areaPath} fill={`url(#${gradId})`} />
              </>
            ) : null}
            <Line x1={0} y1={0} x2={VW} y2={0} stroke={t.outline} strokeWidth={1} {...ns} />
            <Line x1={0} y1={VH} x2={VW} y2={VH} stroke={t.outline} strokeWidth={1} {...ns} />
            {budgetPct !== null ? (
              <Line
                x1={0}
                y1={yOf(budgetVal as number, dom)}
                x2={VW}
                y2={yOf(budgetVal as number, dom)}
                stroke={t.warn}
                strokeWidth={1}
                strokeDasharray="3 4"
                {...ns}
              />
            ) : null}
            <Polyline points={pts} fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" {...ns} />
          </StyledSvg>
        ) : null}
        {has && !compact ? (
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: GUTTER - 4 }}>
            <YLabel $color={t.onVar} style={{ top: -5 }}>
              {axis(dom[1], digits)}
            </YLabel>
            {budgetPct !== null ? (
              <YLabel $color={t.warn} $bold style={{ top: `${budgetPct}%`, marginTop: -5 }}>
                {axis(budgetVal as number, 1)}
              </YLabel>
            ) : null}
            <YLabel $color={t.onVar} style={{ bottom: -5 }}>
              {axis(dom[0], digits)}
            </YLabel>
          </View>
        ) : null}
      </ChartArea>

      {subLabels.length > 0 ? (
        <SubLabelsRow>
          {subLabels.map((s, i) => (
            <SubLabelText key={i} $color={t.onVar}>
              {s.label} {s.value === null ? '—' : s.value}
              {wide && unit && s.value !== null ? ` ${unit}` : ''}
            </SubLabelText>
          ))}
        </SubLabelsRow>
      ) : null}
    </GraphTile>
  )
}
