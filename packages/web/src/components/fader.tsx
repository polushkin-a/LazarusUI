// v2 Fader (canon: Ref - Components §14 "Fader · per-user volume on the phone"). Thick and squared for a
// thumb: 64 tall, outer r22 / inner r8, an 8px gap around a 6px --on handle that overhangs by 4. Ticks
// every 12.5%, a long detent at 100%. Fill turns --warn above 150% and --crit at 0. Pointer capture keeps
// the value when a finger drifts off.
import { useState } from 'react'
import styled from 'styled-components'

const Wrap = styled.div<{ $ro?: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 6px;
  opacity: ${(p) => (p.$ro ? 0.55 : 1)};
`
const Head = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
`
const Name = styled.span`
  font-size: 15px;
  font-weight: 700;
  color: var(--on);
`
const RoTag = styled.span`
  font-size: 12px;
  font-weight: 500;
  color: var(--on-var);
  margin-left: 6px;
`
const Val = styled.span<{ $c: string }>`
  font-family: var(--font-mono);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.05em;
  color: ${(p) => p.$c};
`
const Pct = styled.span`
  font-size: 0.5em;
  letter-spacing: 0;
`
const Track = styled.div<{ $ro?: boolean }>`
  position: relative;
  height: 64px;
  cursor: ${(p) => (p.$ro ? 'default' : 'ew-resize')};
  touch-action: none;
`
const Fill = styled.div<{ $pct: number; $c: string }>`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: max(0px, ${(p) => p.$pct}% - 8px);
  border-radius: 22px 8px 8px 22px;
  background: ${(p) => p.$c};
`
const Rest = styled.div<{ $pct: number }>`
  position: absolute;
  inset: 0 0 0 calc(${(p) => p.$pct}% + 8px);
  border-radius: 8px 22px 22px 8px;
  background: var(--track);
`
const Tick = styled.div<{ $at: number; $pct: number; $long?: boolean }>`
  position: absolute;
  left: ${(p) => p.$at}%;
  top: 50%;
  width: 2px;
  height: ${(p) => (p.$long ? 20 : 12)}px;
  border-radius: 2px;
  background: ${(p) => (p.$at < p.$pct ? 'var(--on-primary)' : 'var(--on-var)')};
  opacity: 0.5;
  transform: translate(-50%, -50%);
`
const Handle = styled.div<{ $pct: number; $drag: boolean }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  top: -4px;
  bottom: -4px;
  width: ${(p) => (p.$drag ? 4 : 6)}px;
  border-radius: 3px;
  /* The thumb stays white in both themes (reads as a physical fader finger). */
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  transform: translateX(-50%);
  transition: width 0.12s var(--fx, ease);
`
const Scale = styled.div`
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--on-var);
`
const TICKS = [12.5, 25, 37.5, 62.5, 75, 87.5]

export function VolumeFader({
  name,
  value,
  min = 0,
  max = 200,
  step = 5,
  defaultLabel = '100 · default',
  readOnly,
  onChange,
}: {
  name: string
  value: number
  min?: number
  max?: number
  step?: number
  defaultLabel?: string
  readOnly?: boolean
  onChange?: (v: number) => void
}) {
  const [drag, setDrag] = useState(false)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  // fill/value tone: --crit at the floor, --warn above 150%, else --primary.
  const tone = value <= min ? 'var(--crit)' : value > 150 ? 'var(--warn)' : 'var(--primary)'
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
      }
  return (
    <Wrap $ro={readOnly}>
      <Head>
        <Name>
          {name}
          {readOnly && <RoTag>· read-only</RoTag>}
        </Name>
        <Val $c={value <= min ? 'var(--crit)' : value > 150 ? 'var(--warn)' : 'var(--on)'}>
          {value}
          <Pct>%</Pct>
        </Val>
      </Head>
      <Track $ro={readOnly} {...handlers}>
        <Fill $pct={pct} $c={tone} />
        <Rest $pct={pct} />
        {TICKS.map((t) => (
          <Tick key={t} $at={t} $pct={pct} />
        ))}
        <Tick $at={detentPct} $pct={pct} $long />
        <Handle $pct={pct} $drag={drag} />
      </Track>
      <Scale>
        <span>0</span>
        <span>{defaultLabel}</span>
        <span>{max}</span>
      </Scale>
    </Wrap>
  )
}
