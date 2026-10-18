// v2 CSV recorder (canon: Ref - Components §20 / PC - Telemetry). The Telemetry diagnostic log card:
// while recording the card turns --crit-c, a timer and a moving wave appear, and the button squares
// off into "Stop & save". Self-timed — the Telemetry tab passes its own start/stop handlers.
import { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'

const WAVE = (() => {
  let d = 'M 0 5'
  for (let x = 0; x <= 448; x += 1) d += ` L ${x} ${(5 + Math.sin((x / 28) * Math.PI * 2) * 1.9).toFixed(2)}`
  return d
})()

const Card = styled.div<{ $rec: boolean }>`
  border-radius: 20px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: ${(p) => (p.$rec ? 'var(--crit-c)' : 'var(--s2)')};
  transition: background-color 0.23s var(--fx);
`
const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`
const Title = styled.div`
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
`
const OkBadge = styled.span`
  height: 20px;
  padding: 0 8px;
  border-radius: 10px;
  background: var(--ok-c);
  color: var(--ok);
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 3px;
`
const Sub = styled.div`
  font-size: 12px;
  color: var(--on-var);
`
const Timer = styled.span`
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 15px;
  font-weight: 700;
  color: var(--crit);
`
const WaveBox = styled.div`
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  position: relative;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 3px, #000 calc(100% - 3px), transparent);
  mask-image: linear-gradient(90deg, transparent 0, #000 3px, #000 calc(100% - 3px), transparent);
`
const Btn = styled.button<{ $rec: boolean }>`
  height: 44px;
  border: none;
  border-radius: ${(p) => (p.$rec ? '14px' : '22px')};
  background: ${(p) => (p.$rec ? 'var(--crit)' : 'var(--primary)')};
  color: ${(p) => (p.$rec ? 'var(--on-status)' : 'var(--on-primary)')};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: var(--font-ui);
  font-size: 14.5px;
  font-weight: 700;
  cursor: pointer;
  transition:
    border-radius 0.36s var(--sp-fast),
    background-color 0.23s var(--fx),
    transform 0.36s var(--sp-fast);
  &:active {
    transform: scale(0.96);
  }
`
export function CsvRecorder() {
  const [rec, setRec] = useState(false)
  const [secs, setSecs] = useState(0)
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  useEffect(() => () => clearInterval(timer.current), [])
  const toggle = () => {
    if (rec) {
      clearInterval(timer.current)
      setRec(false)
    } else {
      setSecs(0)
      setRec(true)
      clearInterval(timer.current)
      timer.current = setInterval(() => setSecs((s) => s + 1), 1000)
    }
  }
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  return (
    <Card $rec={rec}>
      <Head>
        <div style={{ flex: 1 }}>
          <Title>
            Diagnostic CSV log
            <OkBadge>
              <Icon name="check" size={13} color="var(--ok)" />
              Working
            </OkBadge>
          </Title>
          <Sub>Compare against HWiNFO · active pool only</Sub>
        </div>
        {rec && (
          <Timer>
            {mm}:{ss}
          </Timer>
        )}
      </Head>
      {rec && (
        <WaveBox>
          <svg
            viewBox="0 0 400 10"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 'calc(100% + 28px)',
              height: 10,
              animation: 'lzWave 1.4s linear infinite',
            }}
          >
            <path
              d={WAVE}
              fill="none"
              stroke="var(--crit)"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </WaveBox>
      )}
      <Btn $rec={rec} onClick={toggle}>
        <Icon name={rec ? 'stop' : 'fiber_manual_record'} size={20} color="currentColor" />
        {rec ? 'Stop & save CSV' : 'Record CSV log'}
      </Btn>
    </Card>
  )
}
