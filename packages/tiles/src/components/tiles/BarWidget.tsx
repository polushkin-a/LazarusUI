import styled from 'styled-components/native'
import { View } from 'react-native'
import { level, zone, zoneFill, type Theme } from '@lazarus-ui/native'
import { fraction, whole, type WidgetBox } from './helpers'
import { TileCol, LabelText, UnitText, ValueTextMono } from './Widget.styles'

export interface BarWidgetProps {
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

/** Where a bar's detent sits, in % of the track — null for none. */
export function markAt(mark: boolean | number | undefined, max: number, min = 0): number | null {
  if (mark === true) return 90
  if (typeof mark !== 'number' || !(max > min)) return null
  return fraction(mark, min, max) * 100
}

// ── Inline bar (h = 1): label + value on a baseline row, 8px track below. ──
const BarTrack = styled.View<{ $bgColor: string }>`
  width: 100%;
  height: 8px;
  border-radius: 4px;
  background-color: ${(props) => props.$bgColor};
`
const BarFill = styled.View<{ $pct: number; $bgColor: string }>`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: ${(props) => props.$pct}%;
  border-radius: 4px;
  background-color: ${(props) => props.$bgColor};
`
const BarNotch = styled.View<{ $leftPct: number; $bgColor: string }>`
  position: absolute;
  left: ${(props) => props.$leftPct}%;
  top: -3px;
  bottom: -3px;
  width: 2px;
  border-radius: 1px;
  background-color: ${(props) => props.$bgColor};
  opacity: 0.45;
  transform: translateX(-1px);
`

// ── Tall bar (h ≥ 2, isTBar): label top, big value, a 16px rounded bar at the bottom with a 90% mark. ──
const TBarRow = styled.View`
  width: 100%;
  height: 16px;
  flex-direction: row;
  position: relative;
`
const TBarFill = styled.View<{ $pct: number; $bgColor: string }>`
  width: ${(props) => props.$pct}%;
  border-top-left-radius: 8px;
  border-bottom-left-radius: 8px;
  border-top-right-radius: 3px;
  border-bottom-right-radius: 3px;
  background-color: ${(props) => props.$bgColor};
`
const TBarRest = styled.View`
  flex: 1;
  margin-left: 3px;
  border-top-left-radius: 3px;
  border-bottom-left-radius: 3px;
  border-top-right-radius: 8px;
  border-bottom-right-radius: 8px;
`
const TBarMark = styled.View`
  position: absolute;
  left: 90%;
  top: -4px;
  bottom: -4px;
  width: 3px;
  border-radius: 2px;
  opacity: 0.7;
`

/**
 * Horizontal fill bar. At 1-tall it's the inline label + value + 8px track; at 2+ tall it's the v2
 * "tall bar" — label on top, a big mono value, and a thick 16px rounded bar with a 90% detent. The fill
 * is primary at ok (not the green status); the value turns warn/crit only when it crosses its threshold.
 */
export function BarWidget({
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
}: BarWidgetProps) {
  const lv = value === null ? 0 : level(value, warn, crit)
  const valueColor = value === null || lv === 0 ? t.on : zone(t, value, warn, crit)
  const fillColor = value === null ? t.track : zoneFill(t, value, warn, crit)
  const isCrit = lv === 2
  const pct = value === null ? 0 : fraction(value, min, max)
  const display = value === null ? '—' : whole(value)
  const markPct = markAt(mark, max, min)

  const cw = box ? Math.round((box.width + 16) / 90) : 2
  const ch = box ? Math.round((box.height + 16) / 90) : 1

  // One column (1×2–1×4 — a one-row bar the phone turned): the same inline bar, turned a quarter anticlockwise on
  // its side — the label reads upward, the fill grows from the bottom — and only the value turned back upright, in
  // its place at the end of the label row (user, 2026-11-02). Sized to fit across the column, not along it.
  if (cw === 1 && box.height > box.width * 1.5) {
    const L = box.height // the bar's length, along the column
    const S = box.width // its thickness, across
    const across = S - 20 - 7 - 8 // the label row's room: the column less the padding, the gap and the track
    const chars = String(display).length * 0.6 + (unit ? unit.length * 0.6 * 0.55 : 0)
    const sfs = Math.max(11, Math.min(26, Math.floor(across / chars)))
    return (
      <TileCol t={t} tint={isCrit ? t.critC : undefined} style={{ ...box, padding: 0 }}>
        <View
          style={{
            position: 'absolute',
            left: (S - L) / 2,
            top: (L - S) / 2,
            width: L,
            height: S,
            paddingHorizontal: 14,
            paddingVertical: 10,
            justifyContent: 'center',
            gap: 7,
            transform: [{ rotate: '-90deg' }],
          }}
        >
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <LabelText numberOfLines={1} $color={t.on} style={{ flexShrink: 1 }}>
              {label}
            </LabelText>
            <ValueTextMono
              numberOfLines={1}
              $size={sfs}
              $color={valueColor}
              style={{ transform: [{ rotate: '90deg' }] }}
            >
              {display}
              {unit ? (
                <UnitText $size={Math.round(sfs * 0.55)} $color={t.onVar}>
                  {unit}
                </UnitText>
              ) : null}
            </ValueTextMono>
          </View>
          <BarTrack $bgColor={t.track}>
            <BarFill $pct={pct * 100} $bgColor={fillColor} />
            {markPct !== null ? <BarNotch $leftPct={markPct} $bgColor={t.on} /> : null}
          </BarTrack>
        </View>
      </TileCol>
    )
  }

  // Tall bar (h ≥ 2).
  if (ch >= 2) {
    const W0 = box.width
    const uRaw = unit || ''
    // A long unit ("/ 16 GB") drops off the big value and moves to the sub line.
    const long = uRaw.includes('/') || uRaw.trim().length > 3
    const uu = long ? '' : uRaw
    const lw = label.length * 9.8 + 8
    // Size for the widest value the bar can show (its max), not the current one — else the layout flips
    // between inline and stacked (and the value font jumps) as the reading gains or loses a digit.
    const digits = Math.max(String(display).length, String(whole(max)).length)
    const vch = digits * 0.56 + uu.length * 0.55 * 0.62 + 0.1
    const inl = Math.floor((W0 - 36 - lw - 8) / vch)
    const stack = inl < 30
    const tvfs = stack ? Math.max(22, Math.min(40, Math.floor((W0 - 36) / vch))) : Math.min(40, inl)
    const sub = long
      ? `${display} ${uRaw.replace('/', 'of').trim()}`
      : mark === true
        ? 'Mark at 90%, no alert'
        : typeof mark === 'number'
          ? `Mark at ${whole(mark)}`
          : ''
    return (
      <TileCol
        t={t}
        tint={isCrit ? t.critC : undefined}
        style={{
          ...box,
          paddingHorizontal: 18,
          paddingVertical: 0,
          justifyContent: 'center',
          alignItems: 'stretch',
          gap: 10,
        }}
      >
        <View
          style={{
            flexDirection: stack ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: stack ? 'stretch' : 'baseline',
            gap: stack ? 4 : 8,
          }}
        >
          <LabelText numberOfLines={1} $size={17} $color={t.on} style={{ flexShrink: 1 }}>
            {label}
          </LabelText>
          <ValueTextMono
            numberOfLines={1}
            $size={tvfs}
            $color={valueColor}
            style={stack ? { alignSelf: 'flex-end' } : undefined}
          >
            {display}
            {uu ? (
              <UnitText $size={Math.round(tvfs * 0.55)} $color={t.onVar}>
                {uu}
              </UnitText>
            ) : null}
          </ValueTextMono>
        </View>
        <TBarRow>
          <TBarFill $pct={pct * 100} $bgColor={fillColor} />
          <TBarRest style={{ backgroundColor: t.track }} />
          {markPct !== null ? <TBarMark style={{ backgroundColor: t.onVar, left: `${markPct}%` }} /> : null}
        </TBarRow>
        {sub ? (
          <LabelText numberOfLines={1} $size={13} $color={t.onVar} style={{ fontWeight: '500' }}>
            {sub}
          </LabelText>
        ) : null}
      </TileCol>
    )
  }

  // Inline bar (h = 1).
  const vfs = cw >= 3 ? 30 : 26
  return (
    <TileCol
      t={t}
      tint={isCrit ? t.critC : undefined}
      style={{ ...box, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center', gap: 7 }}
    >
      <View
        style={{ width: '100%', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 4 }}
      >
        <LabelText numberOfLines={1} $color={t.on} style={{ flexShrink: 1, maxWidth: '100%' }}>
          {label}
        </LabelText>
        <ValueTextMono numberOfLines={1} $size={vfs} $color={valueColor}>
          {display}
          {unit ? (
            <UnitText $size={Math.round(vfs * 0.55)} $color={t.onVar}>
              {unit}
            </UnitText>
          ) : null}
        </ValueTextMono>
      </View>
      <BarTrack $bgColor={t.track}>
        <BarFill $pct={pct * 100} $bgColor={fillColor} />
        {markPct !== null ? <BarNotch $leftPct={markPct} $bgColor={t.on} /> : null}
      </BarTrack>
    </TileCol>
  )
}
