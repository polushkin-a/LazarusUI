// v2 CSV recorder (canon: Ref - Components §20 / PC - Telemetry). The Telemetry diagnostic log card:
// while recording the card turns --crit-c, a timer and a moving wave appear, and the button squares
// off into "Stop & save". Self-timed — the Telemetry tab passes its own start/stop handlers.
import { type HTMLAttributes, type Ref, useEffect, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, sc, fs } from '../system'

const WAVE = (() => {
  let d = 'M 0 5'
  for (let x = 0; x <= 448; x += 1) d += ` L ${x} ${(5 + Math.sin((x / 28) * Math.PI * 2) * 1.9).toFixed(2)}`
  return d
})()

const Card = styled.div<{ $rec: boolean }>`
  border-radius: 20px;
  padding: ${sc(14)};
  display: flex;
  flex-direction: column;
  gap: ${sc(10)};
  background: ${(p) => (p.$rec ? 'var(--crit-c)' : 'var(--s2)')};
  transition: background-color 0.23s var(--fx);
`
const Head = styled.div`
  display: flex;
  align-items: center;
  gap: ${sc(10)};
`
const Title = styled.div`
  font-size: ${fs(14)};
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: ${sc(8)};
`
const OkBadge = styled.span`
  height: ${sc(20)};
  padding: 0 ${sc(8)};
  border-radius: 10px;
  background: var(--ok-c);
  color: var(--ok);
  font-size: ${fs(11)};
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: ${sc(3)};
`
const Sub = styled.div`
  font-size: ${fs(12)};
  color: var(--on-var);
`
const Timer = styled.span`
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: ${fs(15)};
  font-weight: 700;
  color: var(--crit);
`
const WaveBox = styled.div`
  height: ${sc(10)};
  border-radius: 999px;
  overflow: hidden;
  position: relative;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 ${sc(3)}, #000 calc(100% - ${sc(3)}), transparent);
  mask-image: linear-gradient(90deg, transparent 0, #000 ${sc(3)}, #000 calc(100% - ${sc(3)}), transparent);
`
const Btn = styled.button<{ $rec: boolean }>`
  height: ${sc(44)};
  border: none;
  border-radius: ${(p) => (p.$rec ? '14px' : '22px')};
  background: ${(p) => (p.$rec ? 'var(--crit)' : 'var(--primary)')};
  color: ${(p) => (p.$rec ? 'var(--on-status)' : 'var(--on-primary)')};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${sc(8)};
  font-family: var(--font-ui);
  font-size: ${fs(14.5)};
  font-weight: 700;
  cursor: pointer;
  transition:
    border-radius 0.36s var(--sp-fast),
    background-color 0.23s var(--fx),
    transform 0.36s var(--sp-fast);
  &:active {
    transform: scale(0.97);
    border-radius: 14px;
  }
  &:disabled {
    opacity: 0.45;
    cursor: default;
    transform: none;
  }
`
// The last run's outcome under the header: a saved file (--ok chip) or a write error (--crit chip).
const ResultRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${sc(10)};
  padding: ${sc(8)} ${sc(10)};
  border-radius: 14px;
  background: var(--s1);
`
const ResultChip = styled.div<{ $ok: boolean }>`
  width: ${sc(32)};
  height: ${sc(32)};
  flex: none;
  border-radius: 10px;
  background: ${(p) => (p.$ok ? 'var(--ok-c)' : 'var(--crit-c)')};
  display: grid;
  place-items: center;
`
const ResultTitle = styled.div`
  font-size: ${fs(13)};
  font-weight: 700;
`
const ResultDetail = styled.div`
  font-family: var(--font-mono);
  font-size: ${fs(11)};
  color: var(--on-var);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`
export interface CsvResult {
  ok: boolean
  title: string
  detail: string
}

/** Self-managed by default; pass `recording` + `onToggle` to drive it from real logging state. */
export interface CsvRecorderProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'recording' | 'onToggle' | 'result' | 'disabled' | 'sub'> {
  recording?: boolean
  onToggle?: () => void
  result?: CsvResult
  disabled?: boolean
  sub?: string
  ref?: Ref<HTMLDivElement>
}

export function CsvRecorder({
  recording,
  onToggle,
  result,
  disabled,
  sub = 'Compare against HWiNFO · active pool only',
  ...props
}: CsvRecorderProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-CsvRecorder', props)
  const [own, setOwn] = useState(false)
  const rec = recording ?? own
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    if (!rec) return
    setSecs(0)
    const id = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [rec])
  const toggle = () => (onToggle ? onToggle() : setOwn((r) => !r))
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  return (
    <Card {...lzRest} className={lzClass} style={lzStyle} $rec={rec}>
      <Head>
        <div style={{ flex: 1 }}>
          <Title>
            Diagnostic CSV log
            <OkBadge>
              <Icon name="check" size={13} color="var(--ok)" />
              Working
            </OkBadge>
          </Title>
          <Sub>{sub}</Sub>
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
      {!rec && result && (
        <ResultRow>
          <ResultChip $ok={result.ok}>
            <Icon
              name={result.ok ? 'description' : 'error'}
              size={18}
              color={result.ok ? 'var(--ok)' : 'var(--crit)'}
            />
          </ResultChip>
          <div style={{ flex: 1, minWidth: 0 }}>
            <ResultTitle>{result.title}</ResultTitle>
            <ResultDetail>{result.detail}</ResultDetail>
          </div>
        </ResultRow>
      )}
      <Btn $rec={rec} onClick={toggle} disabled={disabled}>
        <Icon name={rec ? 'stop' : 'fiber_manual_record'} size={20} color="currentColor" />
        {rec ? 'Stop & save CSV' : 'Record CSV log'}
      </Btn>
    </Card>
  )
}
