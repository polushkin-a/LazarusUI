'use client'
// v2 shortcut recorder (canon: Ref - Components §19). Click to arm; keys show as keycaps; a conflict
// draws a --warn ring + note. Re-record and clear live inside the pad.
// Parts: .lz-shortcut-recorder[data-recording][data-conflict][data-disabled] · __pad · __dot · __keys · __key ·
// __keycap · __plus · __hint · __record · __lead · __button · __button-icon · __conflict · __conflict-icon.
import { type HTMLAttributes, type KeyboardEvent, type Ref, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './shortcut.css'

const PRETTY: Record<string, string> = {
  Control: 'Ctrl',
  Meta: 'Win',
  ' ': 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
}
export interface ShortcutRecorderProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'combo' | 'conflict' | 'disabled' | 'onChange'> {
  combo: string[]
  conflict?: string
  disabled?: boolean
  onChange: (combo: string[]) => void
  ref?: Ref<HTMLDivElement>
}

export function ShortcutRecorder({ combo, conflict, disabled, onChange, ...props }: ShortcutRecorderProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-shortcut-recorder', props)
  const [rec, setRec] = useState(false)
  const [mods, setMods] = useState<string[]>([])
  const curMods = (e: KeyboardEvent) => {
    const m: string[] = []
    if (e.ctrlKey) m.push('Ctrl')
    if (e.altKey) m.push('Alt')
    if (e.shiftKey) m.push('Shift')
    if (e.metaKey) m.push('Win')
    return m
  }
  const capture = (e: KeyboardEvent) => {
    if (!rec) return
    e.preventDefault()
    const m = curMods(e)
    const k = e.key
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(k)) {
      setMods(m)
    } else {
      onChange([...m, (PRETTY[k] ?? k).toUpperCase()])
      setRec(false)
      setMods([])
    }
  }
  const start = () => {
    if (disabled) return
    setRec(true)
    setMods([])
  }
  const caps = (ks: string[]) =>
    ks.map((k, i) => (
      <span key={`${k}-${i}`} className="lz-shortcut-recorder__key">
        {i > 0 && <span className="lz-shortcut-recorder__plus">+</span>}
        <span className="lz-shortcut-recorder__keycap">{k}</span>
      </span>
    ))
  return (
    <div
      data-recording={rec || undefined}
      data-conflict={conflict ? '' : undefined}
      data-disabled={disabled || undefined}
      {...lzRest}
      className={lzClass}
      style={lzStyle}
    >
      <div
        className="lz-shortcut-recorder__pad"
        tabIndex={disabled ? -1 : 0}
        onClick={rec || combo.length ? undefined : start}
        onKeyDown={capture}
      >
        {rec ? (
          <>
            <span className="lz-shortcut-recorder__dot" />
            <span className="lz-shortcut-recorder__keys">
              {caps(mods)}
              <span className="lz-shortcut-recorder__hint">
                {mods.length ? '+ press a key…' : 'Listening… press a combo'}
              </span>
            </span>
            <button
              type="button"
              className="lz-shortcut-recorder__button"
              onClick={() => {
                setRec(false)
                setMods([])
              }}
              title="Cancel"
            >
              <Icon className="lz-shortcut-recorder__button-icon" name="close" />
            </button>
          </>
        ) : combo.length ? (
          <>
            <span className="lz-shortcut-recorder__keys">{caps(combo)}</span>
            <button type="button" className="lz-shortcut-recorder__button" onClick={start} title="Re-record">
              <Icon className="lz-shortcut-recorder__button-icon" name="refresh" />
            </button>
            <button type="button" className="lz-shortcut-recorder__button" onClick={() => onChange([])} title="Clear">
              <Icon className="lz-shortcut-recorder__button-icon" name="close" />
            </button>
          </>
        ) : (
          <>
            <Icon className="lz-shortcut-recorder__lead" name="keyboard" />
            <span className="lz-shortcut-recorder__hint">Click, then press keys</span>
            {!disabled && <span className="lz-shortcut-recorder__record">Record</span>}
          </>
        )}
      </div>
      {conflict && (
        <div className="lz-shortcut-recorder__conflict">
          <Icon className="lz-shortcut-recorder__conflict-icon" name="warning" />
          {conflict}
        </div>
      )}
    </div>
  )
}
