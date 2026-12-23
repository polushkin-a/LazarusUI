'use client'
// shortcut recorder. Click or Enter to arm; keys show as keycaps; a conflict
// draws a --vsl-warn ring + note. Re-record and clear live inside the pad.
// Parts: .vsl-shortcut-recorder[data-recording][data-conflict][data-disabled] · __pad · __dot · __keys · __key ·
// __keycap · __plus · __hint · __start · __record · __lead · __button · __button-icon · __conflict · __conflict-icon.
import {
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { keyName } from '@vessel-ui/core'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './shortcut.css'

const PRETTY: Record<string, string> = {
  Control: 'Ctrl',
  ' ': 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
}
const MODIFIERS = ['Control', 'Alt', 'Shift', 'Meta', 'AltGraph', 'OS']

/** What the Meta key is called where the page runs: Cmd on Apple, Win on Windows, Meta elsewhere. */
function metaName(): string {
  if (typeof navigator === 'undefined') return 'Meta'
  const p =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform
  return /mac|iphone|ipad/i.test(p) ? 'Cmd' : /win/i.test(p) ? 'Win' : 'Meta'
}

export interface ShortcutRecorderLabels {
  /** Empty pad. Default `Click, then press keys`. */
  idle?: string
  /** The call to action in an empty pad. Default `Record`. */
  record?: string
  /** Armed, nothing held yet. Default `Listening… press a combo`. */
  listening?: string
  /** Armed with modifiers held. Default `+ press a key…`. */
  pressKey?: string
  cancel?: string
  rerecord?: string
  clear?: string
}

export interface ShortcutRecorderProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'combo' | 'conflict' | 'disabled' | 'onChange'> {
  combo: string[]
  conflict?: string
  disabled?: boolean
  onChange: (combo: string[]) => void
  /** Texts (i18n). */
  labels?: ShortcutRecorderLabels
  /** The Meta key's name in a combo. Default by platform: `Cmd` (Apple), `Win` (Windows), else `Meta`. */
  metaLabel?: string
  ref?: Ref<HTMLDivElement>
}

/**
 * Arm it (click, or Enter / Space on its button), then press a combo. While armed, Esc cancels and Tab leaves (neither
 * is recorded); focus leaving the pad disarms it.
 */
export function ShortcutRecorder({
  combo,
  conflict,
  disabled,
  onChange,
  labels,
  metaLabel,
  ...props
}: ShortcutRecorderProps) {
  const { className: vslClass, style: vslStyle, rest: vslRest } = rootProps('vsl-shortcut-recorder', props)
  const L = {
    idle: 'Click, then press keys',
    record: 'Record',
    listening: 'Listening… press a combo',
    pressKey: '+ press a key…',
    cancel: 'Cancel',
    rerecord: 'Re-record',
    clear: 'Clear',
    ...labels,
  }
  const hintId = useId()
  const pad = useRef<HTMLDivElement>(null)
  const [rec, setRec] = useState(false)
  const [mods, setMods] = useState<string[]>([])
  // Armed, the pad takes focus (it reads the keys); disarmed from inside, focus goes to the pad's first button
  // instead of falling to <body> with the pad's tab stop.
  const refocus = useRef(false)
  useEffect(() => {
    if (rec) pad.current?.focus()
    else if (refocus.current) pad.current?.querySelector('button')?.focus()
    refocus.current = false
  }, [rec])
  const curMods = (e: KeyboardEvent) => {
    const m: string[] = []
    if (e.ctrlKey) m.push('Ctrl')
    if (e.altKey) m.push('Alt')
    if (e.shiftKey) m.push('Shift')
    if (e.metaKey) m.push(metaLabel ?? metaName())
    return m
  }
  const stop = (keepFocus = true) => {
    refocus.current = keepFocus
    setRec(false)
    setMods([])
  }
  const capture = (e: KeyboardEvent) => {
    // Keys on the pad itself only: Enter on its Cancel button presses that button.
    if (!rec || e.target !== e.currentTarget) return
    const k = e.key
    if (k === 'Tab') return // focus moves on; the blur disarms
    e.preventDefault()
    if (k === 'Escape' && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) return stop()
    if (MODIFIERS.includes(k)) return setMods(curMods(e))
    onChange([...curMods(e), keyName(e, PRETTY)])
    stop()
  }
  const leave = (e: FocusEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) stop(false)
  }
  const start = () => {
    if (disabled) return
    setRec(true)
    setMods([])
  }
  const caps = (ks: string[]) =>
    ks.map((k, i) => (
      <span key={`${k}-${i}`} className="vsl-shortcut-recorder__key">
        {i > 0 && <span className="vsl-shortcut-recorder__plus">+</span>}
        <span className="vsl-shortcut-recorder__keycap">{k}</span>
      </span>
    ))
  const iconButton = (icon: string, label: string, onClick: () => void) => (
    <button
      type="button"
      className="vsl-shortcut-recorder__button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={label}
      aria-label={label}
      disabled={disabled}
    >
      <Icon className="vsl-shortcut-recorder__button-icon" name={icon} />
    </button>
  )
  return (
    <div
      data-recording={rec || undefined}
      data-conflict={conflict ? '' : undefined}
      data-disabled={disabled || undefined}
      {...vslRest}
      className={vslClass}
      style={vslStyle}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the armed pad is focused and captures the combo; idle, its buttons are the controls */}
      <div
        ref={pad}
        className="vsl-shortcut-recorder__pad"
        // Focusable only while armed (it takes the keys then); otherwise its buttons are the stops.
        tabIndex={rec ? 0 : undefined}
        aria-describedby={rec ? hintId : undefined}
        onKeyDown={capture}
        // A modifier let go drops out of the keycaps shown.
        onKeyUp={rec ? (e) => setMods(curMods(e)) : undefined}
        onBlur={rec ? leave : undefined}
      >
        {rec ? (
          <>
            <span className="vsl-shortcut-recorder__dot" />
            <span className="vsl-shortcut-recorder__keys">
              {caps(mods)}
              <span className="vsl-shortcut-recorder__hint" id={hintId} aria-live="polite">
                {mods.length ? L.pressKey : L.listening}
              </span>
            </span>
            {iconButton('close', L.cancel, () => stop())}
          </>
        ) : combo.length ? (
          <>
            <span className="vsl-shortcut-recorder__keys">{caps(combo)}</span>
            {iconButton('refresh', L.rerecord, start)}
            {iconButton('close', L.clear, () => onChange([]))}
          </>
        ) : (
          <button type="button" className="vsl-shortcut-recorder__start" onClick={start} disabled={disabled}>
            <Icon className="vsl-shortcut-recorder__lead" name="keyboard" />
            <span className="vsl-shortcut-recorder__hint">{L.idle}</span>
            {!disabled && <span className="vsl-shortcut-recorder__record">{L.record}</span>}
          </button>
        )}
      </div>
      {conflict && (
        <div className="vsl-shortcut-recorder__conflict">
          <Icon className="vsl-shortcut-recorder__conflict-icon" name="warning" filled />
          {conflict}
        </div>
      )}
    </div>
  )
}
