// v2 Fader (canon: Ref - Components §14 "Fader · per-user volume on the phone"). Thick and squared for a
// thumb: 64 tall, outer r22 / inner r8, an 8px gap around a 6px --on handle that overhangs by 4. Ticks
// every 12.5%, a long detent at 100%. Fill turns --warn above 150% and --crit at 0. Pointer capture keeps
// the value when a finger drifts off.
import { type HTMLAttributes, type KeyboardEvent, type Ref, useState } from 'react'
import styled from 'styled-components'
import { type NativeProps, rootProps, type StyleProps, useControlled, sc, fs } from '../system'

const Wrap = styled.div<{ $ro?: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${sc(8)};
  opacity: ${(p) => (p.$ro ? 0.45 : 1)};
`
const Head = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
`
const Name = styled.span`
  font-size: ${fs(14)};
  font-weight: 700;
  color: var(--on);
`
const RoTag = styled.span`
  font-size: ${fs(12)};
  font-weight: 600;
  color: var(--on-var);
`
const Val = styled.span<{ $c: string }>`
  font-family: var(--font-mono);
  font-size: ${fs(24)};
  font-weight: 700;
  letter-spacing: -0.05em;
  color: ${(p) => p.$c};
`
const Pct = styled.span`
  font-size: 0.55em;
  letter-spacing: 0;
  color: var(--on-var);
`
const Track = styled.div<{ $ro?: boolean }>`
  position: relative;
  height: ${sc(64)};
  cursor: ${(p) => (p.$ro ? 'default' : 'ew-resize')};
  touch-action: none;
`
const Fill = styled.div<{ $pct: number; $c: string }>`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: max(0px, ${(p) => p.$pct}% - ${sc(8)});
  border-radius: 22px 8px 8px 22px;
  background: ${(p) => p.$c};
`
const Rest = styled.div<{ $pct: number }>`
  position: absolute;
  inset: 0 0 0 calc(${(p) => p.$pct}% + ${sc(8)});
  border-radius: 8px 22px 22px 8px;
  background: var(--track);
`
// Ticks 2×12 at .5; the 100% detent is a longer 3×24 at .9 (hidden while the handle sits on it).
const Tick = styled.div<{ $at: number; $pct: number; $long?: boolean }>`
  position: absolute;
  left: ${(p) => p.$at}%;
  top: 50%;
  width: ${(p) => (p.$long ? 3 : 2)}px;
  height: ${(p) => (p.$long ? 24 : 12)}px;
  border-radius: 2px;
  background: ${(p) => (p.$at < p.$pct ? 'var(--on-primary)' : 'var(--on-var)')};
  opacity: ${(p) => (p.$long ? 0.9 : 0.5)};
  transform: translate(-50%, -50%);
`
const Handle = styled.div<{ $pct: number; $drag: boolean }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  top: -4px;
  bottom: -4px;
  width: ${(p) => (p.$drag ? 4 : 6)}px;
  border-radius: 3px;
  background: var(--on);
  transform: translateX(-50%);
  transition: width 0.12s var(--fx, ease);
`
const Scale = styled.div`
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: ${fs(12)};
  font-weight: 600;
  color: var(--on-var);
`
const TICKS = [12.5, 25, 37.5, 62.5, 75, 87.5]

export interface VolumeFaderProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Title above the track (also the accessible name). */
  name: string
  /** Controlled value (percent); leave out (with `defaultValue`) for an uncontrolled fader. */
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  /** Middle label of the scale row. */
  defaultLabel?: string
  /** Above this the value turns --warn (default 150). */
  warnAbove?: number
  readOnly?: boolean
  onChange?: (v: number) => void
  ref?: Ref<HTMLDivElement>
}

export function VolumeFader({
  name,
  value: valueProp,
  defaultValue = 100,
  min = 0,
  max = 200,
  step = 5,
  defaultLabel = '100 · default',
  warnAbove = 150,
  readOnly,
  onChange: onChangeProp,
  ...props
}: VolumeFaderProps) {
  const [value, set] = useControlled(valueProp, defaultValue, onChangeProp)
  const onChange = readOnly ? undefined : set
  const [drag, setDrag] = useState(false)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  // fill/value tone: --crit at the floor, --warn above 150%, else --primary.
  const tone = value <= min ? 'var(--crit)' : value > warnAbove ? 'var(--warn)' : 'var(--primary)'
  const detentPct = max > min ? ((100 - min) / (max - min)) * 100 : 50
  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    onChange?.(Math.round((min + f * (max - min)) / step) * step)
  }
  const handlers = readOnly
    ? {}
    : {
        onPointerDown: (e: React.PointerEvent) => {
          e.currentTarget.setPointerCapture?.(e.pointerId)
          setDrag(true)
          at(e)
        },
        onPointerMove: (e: React.PointerEvent) => drag && at(e),
        onPointerUp: () => setDrag(false),
        onKeyDown: (e: KeyboardEvent) => {
          const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key]
          if (d === undefined) return
          e.preventDefault()
          onChange?.(Math.max(min, Math.min(max, value + d)))
        },
      }
  const { className, style, rest } = rootProps('lz-VolumeFader', props)
  return (
    <Wrap $ro={readOnly} {...rest} className={className} style={style}>
      <Head>
        <Name>
          {name}
          {readOnly && <RoTag> · read-only</RoTag>}
        </Name>
        <Val $c={value <= min ? 'var(--crit)' : value > warnAbove ? 'var(--warn)' : 'var(--on)'}>
          {value}
          <Pct>%</Pct>
        </Val>
      </Head>
      <Track
        $ro={readOnly}
        role="slider"
        tabIndex={readOnly ? -1 : 0}
        aria-label={name}
        aria-readonly={readOnly || undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value}%`}
        {...handlers}
      >
        <Fill $pct={pct} $c={tone} />
        <Rest $pct={pct} />
        {TICKS.map((t) => (
          <Tick key={t} $at={t} $pct={pct} />
        ))}
        {value !== 100 && <Tick $at={detentPct} $pct={pct} $long />}
        <Handle $pct={pct} $drag={drag} />
      </Track>
      <Scale>
        <span>0</span>
        <span style={{ color: 'var(--on)' }}>{defaultLabel}</span>
        <span>{max}</span>
      </Scale>
    </Wrap>
  )
}
