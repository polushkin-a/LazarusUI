// v2 shortcut recorder (canon: Ref - Components §19). Click to arm; keys show as keycaps; a conflict
// draws a --warn ring + note. Re-record and clear live inside the pad.
import { useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'

// ── Shortcut recorder (§19): a 52 pad; click to arm (crit ring + pulsing dot), keys show as keycaps,
// a conflict draws a --warn ring + note. Re-record and clear live inside the pad. ──
const RecPad = styled.div<{ $ring: string; $disabled?: boolean }>`
  width: 100%;
  height: 52px;
  box-sizing: border-box;
  border-radius: 16px;
  background: var(--s2);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px 0 14px;
  box-shadow: ${(p) => p.$ring};
  cursor: ${(p) => (p.$disabled ? 'default' : 'pointer')};
  opacity: ${(p) => (p.$disabled ? 0.4 : 1)};
`
const Dot = styled.span`
  width: 10px;
  height: 10px;
  flex: none;
  border-radius: 5px;
  background: var(--crit);
  animation: lzPulse 1.2s ease-in-out infinite;
`
const Keys = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
`
const Keycap = styled.span`
  height: 30px;
  min-width: 30px;
  box-sizing: border-box;
  padding: 0 9px;
  border-radius: 9px;
  background: var(--s3);
  box-shadow: inset 0 -2px 0 var(--outline);
  display: inline-grid;
  place-items: center;
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  color: var(--on);
`
const Plus = styled.span`
  color: var(--on-var);
  font-size: 13px;
`
const RecHint = styled.span`
  flex: 1;
  font-family: var(--font-ui);
  font-size: 14px;
  color: var(--on-var);
`
const RecLabel = styled.span`
  flex: none;
  font-size: 13px;
  font-weight: 700;
  color: var(--primary);
`
const PadBtn = styled.button`
  width: 36px;
  height: 36px;
  flex: none;
  border: none;
  background: transparent;
  border-radius: 18px;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    background: var(--s3);
    color: var(--on);
  }
`
const ConflictNote = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--warn);
`
const PRETTY: Record<string, string> = {
  Control: 'Ctrl',
  Meta: 'Win',
  ' ': 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
}
export function ShortcutRecorder({
  combo,
  conflict,
  disabled,
  onChange,
}: {
  combo: string[]
  conflict?: string
  disabled?: boolean
  onChange: (combo: string[]) => void
}) {
  const [rec, setRec] = useState(false)
  const [mods, setMods] = useState<string[]>([])
  const curMods = (e: React.KeyboardEvent) => {
    const m: string[] = []
    if (e.ctrlKey) m.push('Ctrl')
    if (e.altKey) m.push('Alt')
    if (e.shiftKey) m.push('Shift')
    if (e.metaKey) m.push('Win')
    return m
  }
  const capture = (e: React.KeyboardEvent) => {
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
  const ring = conflict ? 'inset 0 0 0 2px var(--warn)' : rec ? 'inset 0 0 0 2px var(--crit)' : 'none'
  const caps = (ks: string[]) =>
    ks.map((k, i) => (
      <span key={`${k}-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        {i > 0 && <Plus>+</Plus>}
        <Keycap>{k}</Keycap>
      </span>
    ))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <RecPad
        $ring={ring}
        $disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onClick={rec || combo.length ? undefined : start}
        onKeyDown={capture}
      >
        {rec ? (
          <>
            <Dot />
            <Keys>
              {caps(mods)}
              <RecHint style={{ flex: 'none' }}>{mods.length ? '+ press a key…' : 'Listening… press a combo'}</RecHint>
            </Keys>
            <PadBtn
              onClick={() => {
                setRec(false)
                setMods([])
              }}
              title="Cancel"
            >
              <Icon name="close" size={19} color="currentColor" />
            </PadBtn>
          </>
        ) : combo.length ? (
          <>
            <Keys>{caps(combo)}</Keys>
            <PadBtn onClick={start} title="Re-record">
              <Icon name="refresh" size={19} color="currentColor" />
            </PadBtn>
            <PadBtn onClick={() => onChange([])} title="Clear">
              <Icon name="close" size={19} color="currentColor" />
            </PadBtn>
          </>
        ) : (
          <>
            <Icon name="keyboard" size={20} color="var(--on-var)" />
            <RecHint>Click, then press keys</RecHint>
            {!disabled && <RecLabel>Record</RecLabel>}
          </>
        )}
      </RecPad>
      {conflict && (
        <ConflictNote>
          <Icon name="warning" size={15} color="var(--warn)" />
          {conflict}
        </ConflictNote>
      )}
    </div>
  )
}
