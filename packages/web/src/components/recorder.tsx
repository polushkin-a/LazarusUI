'use client'
// v2 CSV recorder (canon: Ref - Components §20 / PC - Telemetry). The Telemetry diagnostic log card:
// while recording the card turns --crit-c, a timer and a moving wave appear, and the button squares
// off into "Stop & save". Self-timed — the Telemetry tab passes its own start/stop handlers.
// Parts: .lz-csv-recorder[data-recording] · __header · __meta · __title · __badge · __badge-icon · __sub · __timer ·
// __wave · __wave-svg · __wave-line · __result[data-ok] · __result-chip · __result-icon · __result-title ·
// __result-detail · __button · __button-icon.
import { type HTMLAttributes, type Ref, useEffect, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './recorder.css'

const WAVE = (() => {
  let d = 'M 0 5'
  for (let x = 0; x <= 448; x += 1) d += ` L ${x} ${(5 + Math.sin((x / 28) * Math.PI * 2) * 1.9).toFixed(2)}`
  return d
})()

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
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-csv-recorder', props)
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
    <div data-recording={rec || undefined} {...lzRest} className={lzClass} style={lzStyle}>
      <div className="lz-csv-recorder__header">
        <div className="lz-csv-recorder__meta">
          <div className="lz-csv-recorder__title">
            Diagnostic CSV log
            <span className="lz-csv-recorder__badge">
              <Icon className="lz-csv-recorder__badge-icon" name="check" />
              Working
            </span>
          </div>
          <div className="lz-csv-recorder__sub">{sub}</div>
        </div>
        {rec && (
          <span className="lz-csv-recorder__timer">
            {mm}:{ss}
          </span>
        )}
      </div>
      {rec && (
        <div className="lz-csv-recorder__wave">
          <svg className="lz-csv-recorder__wave-svg" viewBox="0 0 400 10" preserveAspectRatio="none" aria-hidden="true">
            <path className="lz-csv-recorder__wave-line" d={WAVE} />
          </svg>
        </div>
      )}
      {!rec && result && (
        <div className="lz-csv-recorder__result" data-ok={result.ok || undefined}>
          <div className="lz-csv-recorder__result-chip">
            <Icon className="lz-csv-recorder__result-icon" name={result.ok ? 'description' : 'error'} />
          </div>
          <div className="lz-csv-recorder__meta">
            <div className="lz-csv-recorder__result-title">{result.title}</div>
            <div className="lz-csv-recorder__result-detail">{result.detail}</div>
          </div>
        </div>
      )}
      <button type="button" className="lz-csv-recorder__button" onClick={toggle} disabled={disabled}>
        <Icon className="lz-csv-recorder__button-icon" name={rec ? 'stop' : 'fiber_manual_record'} />
        {rec ? 'Stop & save CSV' : 'Record CSV log'}
      </button>
    </div>
  )
}
