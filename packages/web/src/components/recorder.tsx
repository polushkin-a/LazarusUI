'use client'
// v2 CSV recorder (canon: Ref - Components §20). A log-recording card: while recording the card turns --crit-c, a
// timer and a moving wave appear, and the button squares off into "Stop & save". Self-timed; uncontrolled by default,
// or pass `recording` + `onChange` to drive it from real logging state.
// Parts: .lz-csv-recorder[data-recording] · __header · __meta · __title · __badge · __badge-icon · __sub · __timer ·
// __wave · __wave-svg · __wave-line · __result[data-ok] · __result-chip · __result-icon · __result-title ·
// __result-detail · __button · __button-icon.
import { wavePath } from '@lazarus-ui/core'
import { type HTMLAttributes, type ReactNode, type Ref, useEffect, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, useControlled } from '../system'
import './recorder.css'

const WAVE = wavePath(448)

export interface CsvResult {
  ok: boolean
  title: string
  detail: string
}

export interface CsvRecorderProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'> {
  /** Recording now (controlled). Leave out, optionally with `defaultRecording`, for a self-managed card. */
  recording?: boolean
  defaultRecording?: boolean
  /** Fires with the new state when the button starts or stops the recording. */
  onChange?: (recording: boolean) => void
  /** The last recording's outcome, shown while idle. */
  result?: CsvResult
  disabled?: boolean
  /** Card title. Default `CSV log`. */
  title?: ReactNode
  /** A status chip beside the title (`Working`). */
  badge?: ReactNode
  /** A line under the title. */
  sub?: ReactNode
  /** Button texts (i18n). */
  labels?: { start?: string; stop?: string }
  ref?: Ref<HTMLDivElement>
}

export function CsvRecorder({
  recording,
  defaultRecording = false,
  onChange,
  result,
  disabled,
  title = 'CSV log',
  badge,
  sub,
  labels = {},
  ...props
}: CsvRecorderProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-csv-recorder', props)
  const [rec, setRec] = useControlled(recording, defaultRecording, onChange)
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    if (!rec) return
    setSecs(0)
    const id = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [rec])
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  return (
    <div data-recording={rec || undefined} {...lzRest} className={lzClass} style={lzStyle}>
      <div className="lz-csv-recorder__header">
        <div className="lz-csv-recorder__meta">
          <div className="lz-csv-recorder__title">
            {title}
            {badge != null && (
              <span className="lz-csv-recorder__badge">
                <Icon className="lz-csv-recorder__badge-icon" name="check" />
                {badge}
              </span>
            )}
          </div>
          {sub != null && <div className="lz-csv-recorder__sub">{sub}</div>}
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
      <button type="button" className="lz-csv-recorder__button" onClick={() => setRec(!rec)} disabled={disabled}>
        <Icon className="lz-csv-recorder__button-icon" name={rec ? 'stop' : 'fiber_manual_record'} />
        {rec ? (labels.stop ?? 'Stop & save CSV') : (labels.start ?? 'Record CSV log')}
      </button>
    </div>
  )
}
