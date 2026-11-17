// v2 Slider (canon: Ref - Components §14). Track 32 two-tone (--primary before the handle, --pc after,
// asymmetric 16/6 radii) with an end-stop dot; a 5×48 handle that thins to 3 while dragging and shows a
// value bubble above. Optional ticks + a detent, a scale row, a wider labelled (Volume) form, and a
// `compact` pill (track 8, handle 3×24, leading icon) for Cell size, and an `inline` row form (track 16, handle
// 4×32, no end dot) for settings rows — the canon page sliders (phone click volume, PC polling interval).
import { useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'

const Wrap = styled.div<{ $w?: number }>`
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: ${(p) => (p.$w ? `${p.$w}px` : '100%')};
`
const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
`
const HLabel = styled.span`
  font-size: 13.5px;
  font-weight: 600;
  color: var(--on);
`
const Big = styled.span<{ $c: string }>`
  font-family: var(--font-mono);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.05em;
  color: ${(p) => p.$c};
`
const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`
const Track = styled.div`
  flex: 1;
  position: relative;
  height: 48px;
  display: flex;
  align-items: center;
  cursor: ew-resize;
  touch-action: none;
  border-radius: 999px;
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
`
const Fill = styled.div<{ $pct: number; $c: string }>`
  position: absolute;
  left: 0;
  width: calc(${(p) => p.$pct}% - 7px);
  height: 32px;
  border-radius: 16px 6px 6px 16px;
  background: ${(p) => p.$c};
`
const Rest = styled.div<{ $pct: number }>`
  position: absolute;
  right: 0;
  width: calc(${(p) => 100 - p.$pct}% - 7px);
  height: 32px;
  border-radius: 6px 16px 16px 6px;
  background: var(--pc);
`
const EndDot = styled.div`
  position: absolute;
  right: 10px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--primary);
`
const Handle = styled.div<{ $pct: number; $drag: boolean; $c: string }>`
  position: absolute;
  left: calc(${(p) => p.$pct}% - 2.5px);
  width: ${(p) => (p.$drag ? 3 : 5)}px;
  height: 48px;
  border-radius: 3px;
  background: ${(p) => p.$c};
  transition: width 0.12s var(--fx, ease);
`
// A 3px tick dot: --on-primary over the fill, --on-var past the handle (canon §14).
const Tick = styled.div<{ $pct: number; $over: boolean }>`
  position: absolute;
  left: calc(${(p) => p.$pct}% - 1.5px);
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: ${(p) => (p.$over ? 'var(--on-primary)' : 'var(--on-var)')};
  opacity: 0.6;
`
const Bubble = styled.div<{ $pct: number }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  bottom: 44px;
  transform: translateX(-50%);
  height: 30px;
  padding: 0 10px;
  border-radius: 15px;
  background: var(--on);
  color: var(--bg);
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  white-space: nowrap;
`
const Readout = styled.span<{ $compact?: boolean }>`
  font-family: var(--font-mono);
  font-size: ${(p) => (p.$compact ? 13 : 15)}px;
  font-weight: 700;
  min-width: ${(p) => (p.$compact ? 44 : 48)}px;
  text-align: right;
  white-space: nowrap;
  color: var(--on);
`
const Scale = styled.div`
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--on-var);
`
// ── Compact pill (track 8, handle 3×24) ──
const Pill = styled.div<{ $w?: number }>`
  height: 40px;
  box-sizing: border-box;
  border-radius: 20px;
  background: var(--s2);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px;
  width: ${(p) => (p.$w ? `${p.$w}px` : '100%')};
`
const CTrack = styled.div`
  flex: 1;
  height: 32px;
  position: relative;
  cursor: ew-resize;
  touch-action: none;
  border-radius: 999px;
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
`
const CFill = styled.div<{ $pct: number }>`
  position: absolute;
  left: 0;
  top: 12px;
  height: 8px;
  width: calc(${(p) => p.$pct}% - 5px);
  border-radius: 4px 2px 2px 4px;
  background: var(--primary);
`
const CRest = styled.div<{ $pct: number }>`
  position: absolute;
  right: 0;
  top: 12px;
  height: 8px;
  left: calc(${(p) => p.$pct}% + 5px);
  border-radius: 2px 4px 4px 2px;
  background: var(--pc);
`
// 3×24 at rest; thins and lengthens to 2×28 while dragging (canon compact "dragging").
const CHandle = styled.div<{ $pct: number; $drag: boolean }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  top: ${(p) => (p.$drag ? 2 : 4)}px;
  width: ${(p) => (p.$drag ? 2 : 3)}px;
  height: ${(p) => (p.$drag ? 28 : 24)}px;
  margin-left: -1.5px;
  border-radius: 2px;
  background: var(--primary);
`
// ── Inline row (track 16, radii 8/3, handle 4×32) ──
const ITrack = styled.div`
  flex: 1;
  height: 40px;
  position: relative;
  cursor: ew-resize;
  touch-action: none;
  border-radius: 999px;
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
`
const IFill = styled.div<{ $pct: number; $c: string }>`
  position: absolute;
  left: 0;
  top: 12px;
  height: 16px;
  width: calc(${(p) => p.$pct}% - 5px);
  border-radius: 8px 3px 3px 8px;
  background: ${(p) => p.$c};
`
const IRest = styled.div<{ $pct: number }>`
  position: absolute;
  right: 0;
  top: 12px;
  height: 16px;
  left: calc(${(p) => p.$pct}% + 5px);
  border-radius: 3px 8px 8px 3px;
  background: var(--pc);
`
const IHandle = styled.div<{ $pct: number; $drag: boolean; $c: string }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  top: ${(p) => (p.$drag ? 2 : 4)}px;
  width: ${(p) => (p.$drag ? 3 : 4)}px;
  height: ${(p) => (p.$drag ? 36 : 32)}px;
  margin-left: -2px;
  border-radius: 2px;
  background: ${(p) => p.$c};
`
const CBubble = styled.div<{ $pct: number }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  bottom: 36px;
  transform: translateX(-50%);
  height: 24px;
  padding: 0 8px;
  border-radius: 12px;
  background: var(--on);
  color: var(--bg);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  white-space: nowrap;
`

export function Slider({
  min,
  max,
  step = 1,
  value,
  display,
  onChange,
  compact,
  inline,
  icon,
  ticks,
  scale,
  label,
  tone,
  w,
  readout,
  disabled,
}: {
  min: number
  max: number
  step?: number
  value: number
  display: string
  onChange: (v: number) => void
  compact?: boolean
  /** The settings-row form: track 16, handle 4×32, no end dot (canon page sliders). */
  inline?: boolean
  icon?: string
  ticks?: number[]
  scale?: string[]
  label?: string
  tone?: string
  w?: number
  readout?: boolean
  disabled?: boolean
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const [drag, setDrag] = useState(false)
  const c = tone ?? 'var(--primary)'
  const showReadout = readout ?? (!compact && !label)
  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    onChange(Math.round((min + f * (max - min)) / step) * step)
  }
  // Keyboard, as a native range input: arrows by a step, Page keys by a tenth, Home / End to the ends.
  const big = Math.max(step, (max - min) / 10)
  const keys: Record<string, number> = {
    ArrowRight: step,
    ArrowUp: step,
    ArrowLeft: -step,
    ArrowDown: -step,
    PageUp: big,
    PageDown: -big,
    Home: -Infinity,
    End: Infinity,
  }
  const handlers = {
    role: 'slider',
    tabIndex: disabled ? -1 : 0,
    'aria-label': label,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': value,
    'aria-valuetext': display,
    'aria-disabled': disabled || undefined,
    onKeyDown: (e: React.KeyboardEvent) => {
      const d = keys[e.key]
      if (d === undefined) return
      e.preventDefault()
      const v = Math.max(min, Math.min(max, Math.round((value + d) / step) * step))
      if (v !== value) onChange(v)
    },
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture?.(e.pointerId)
      setDrag(true)
      at(e)
    },
    onPointerMove: (e: React.PointerEvent) => drag && at(e),
    onPointerUp: () => setDrag(false),
  }
  const off = disabled ? { opacity: 0.4, pointerEvents: 'none' as const } : undefined
  if (compact) {
    return (
      <Pill $w={w} style={off}>
        {icon && <Icon name={icon} size={19} color="var(--on-var)" />}
        <CTrack {...handlers}>
          <CFill $pct={pct} />
          <CRest $pct={pct} />
          <CHandle $pct={pct} $drag={drag} />
          {drag && <CBubble $pct={pct}>{display}</CBubble>}
        </CTrack>
        <Readout $compact>{display}</Readout>
      </Pill>
    )
  }
  if (inline) {
    return (
      <Row style={{ ...off, width: w ? `${w}px` : '100%' }}>
        <ITrack {...handlers}>
          <IFill $pct={pct} $c={c} />
          <IRest $pct={pct} />
          <IHandle $pct={pct} $drag={drag} $c={c} />
          {drag && <CBubble $pct={pct}>{display}</CBubble>}
        </ITrack>
        {showReadout && <Readout>{display}</Readout>}
      </Row>
    )
  }
  return (
    <Wrap $w={w} style={off}>
      {label && (
        <Header>
          <HLabel>{label}</HLabel>
          <Big $c={c}>{display}</Big>
        </Header>
      )}
      <Row>
        <Track {...handlers}>
          {drag && <Bubble $pct={pct}>{display}</Bubble>}
          <Fill $pct={pct} $c={c} />
          <Rest $pct={pct} />
          <EndDot />
          {ticks?.map((t) => (
            <Tick key={t} $pct={t * 100} $over={t * 100 < pct} />
          ))}
          <Handle $pct={pct} $drag={drag} $c={c} />
        </Track>
        {showReadout && <Readout>{display}</Readout>}
      </Row>
      {scale && (
        <Scale>
          {scale.map((s, i) => (
            <span key={`${s}-${i}`}>{s}</span>
          ))}
        </Scale>
      )}
    </Wrap>
  )
}
