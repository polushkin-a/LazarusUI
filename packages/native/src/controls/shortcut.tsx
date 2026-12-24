// RN twin of web/components/shortcut — ShortcutRecorder. A phone has no global
// keyboard: the recorder listens to the keyboard on react-native-web only.
import { useEffect, useState } from 'react'
import { Animated, Platform, Pressable, Text, View, type ViewStyle } from 'react-native'
import { keyName, type Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, mono, pstate, ui, useT } from './base'
import { useLoop } from './motion'
import { boxStyle, handleProps, type StyleProps } from '../system'

const PRETTY: Record<string, string> = {
  Control: 'Ctrl',
  Meta: 'Win',
  ' ': 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
}

function Keycap({ t, k }: { t: Theme; k: string }) {
  return (
    <View
      style={{
        height: 30,
        minWidth: 30,
        paddingHorizontal: 9,
        borderRadius: 9,
        backgroundColor: t.s3,
        borderBottomWidth: 2,
        borderBottomColor: t.outline,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ ...mono(700), fontSize: 13, color: t.on }}>{k}</Text>
    </View>
  )
}

function PadBtn({
  t,
  icon,
  label,
  disabled,
  onPress,
}: {
  t: Theme
  icon: string
  label: string
  disabled?: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      {...a11yProps({ label }, disabled)}
      disabled={disabled}
      onPress={onPress}
      style={(s) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pstate(s).hovered && !disabled ? t.s3 : 'transparent',
      })}
    >
      {(s) => <Icon name={icon} size={19} color={pstate(s).hovered ? t.on : t.onVar} />}
    </Pressable>
  )
}

/** Texts (i18n) — the same keys as the DOM recorder's `labels`. */
export interface ShortcutRecorderLabels {
  idle?: string
  record?: string
  listening?: string
  pressKey?: string
  cancel?: string
  rerecord?: string
  clear?: string
}

/** Shortcut recorder: a 52 pad; tap to arm (crit ring + pulsing dot), keys show as keycaps, a conflict draws a
 * --vsl-warn ring + note. Re-record and clear live inside the pad. */
export function ShortcutRecorder({
  combo,
  conflict,
  disabled,
  onChange,
  labels,
  t: tp,
  ...box
}: {
  combo: string[]
  conflict?: string
  disabled?: boolean
  onChange: (combo: string[]) => void
  labels?: ShortcutRecorderLabels
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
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
  const [rec, setRec] = useState(false)
  const [mods, setMods] = useState<string[]>([])
  const pulse = useLoop(600, rec, true)
  useEffect(() => {
    if (!rec || Platform.OS !== 'web' || typeof document === 'undefined') return
    const held = (e: KeyboardEvent) =>
      [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Win'].filter(Boolean) as string[]
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault()
      const m = held(e)
      if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph', 'OS'].includes(e.key)) return setMods(m)
      onChange([...m, keyName(e, PRETTY)])
      setRec(false)
      setMods([])
    }
    // A modifier let go leaves the hint: the keys shown are the keys held.
    const onUp = (e: KeyboardEvent) => setMods(held(e))
    document.addEventListener('keydown', onKey)
    document.addEventListener('keyup', onUp)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('keyup', onUp)
    }
  }, [rec, onChange])
  const start = () => {
    if (disabled) return
    setRec(true)
    setMods([])
  }
  const ringC = conflict ? t.warn : rec ? t.crit : 'transparent'
  const caps = (ks: string[]) =>
    ks.map((k, i) => (
      <View key={`${k}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        {i > 0 ? <Text style={{ ...ui(400), fontSize: 13, color: t.onVar }}>+</Text> : null}
        <Keycap t={t} k={k} />
      </View>
    ))
  const pad: ViewStyle = {
    height: 52,
    borderRadius: 16,
    backgroundColor: t.s2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 12,
    paddingRight: 6,
    borderWidth: 2,
    borderColor: ringC,
    opacity: disabled ? 0.4 : 1,
  }
  return (
    <View {...handleProps(box)} style={[{ gap: 7, alignSelf: 'stretch' }, boxStyle(box)]}>
      {rec || combo.length ? (
        // Not a button: it holds some.
        <View role="group" accessibilityLabel={combo.length ? combo.join('+') : L.listening} style={pad}>
          {rec ? (
            <>
              <Animated.View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: t.crit,
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }),
                }}
              />
              <View
                style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 5, overflow: 'hidden' }}
              >
                {caps(mods)}
                <Text numberOfLines={1} style={{ ...ui(400), fontSize: 14, color: t.onVar }}>
                  {mods.length ? L.pressKey : L.listening}
                </Text>
              </View>
              <PadBtn
                t={t}
                icon="close"
                label={L.cancel}
                onPress={() => {
                  setRec(false)
                  setMods([])
                }}
              />
            </>
          ) : combo.length ? (
            <>
              <View
                style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 5, overflow: 'hidden' }}
              >
                {caps(combo)}
              </View>
              <PadBtn t={t} icon="refresh" label={L.rerecord} disabled={disabled} onPress={start} />
              <PadBtn t={t} icon="close" label={L.clear} disabled={disabled} onPress={() => onChange([])} />
            </>
          ) : null}
        </View>
      ) : (
        <Pressable {...a11yProps({ label: L.record }, disabled)} disabled={disabled} onPress={start} style={pad}>
          <Icon name="keyboard" size={20} color={t.onVar} />
          <Text style={{ flex: 1, ...ui(400), fontSize: 14, color: t.onVar }}>{L.idle}</Text>
          {!disabled ? <Text style={{ ...ui(700), fontSize: 13, color: t.primary }}>{L.record}</Text> : null}
        </Pressable>
      )}
      {conflict ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="warning" filled size={15} color={t.warn} />
          <Text style={{ ...ui(400), fontSize: 12, color: t.warn }}>{conflict}</Text>
        </View>
      ) : null}
    </View>
  )
}
