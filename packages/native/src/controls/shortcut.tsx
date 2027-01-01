// RN twin of web/components/shortcut — ShortcutRecorder. A phone has no global
// keyboard: the recorder listens to the keyboard on react-native-web only.
import { useControlled, useLabels, useLatest } from '@unspoken/vessel-ui-core/react'
import { useEffect, useState } from 'react'
import { Animated, Platform, Pressable, Text, View, type ViewStyle } from 'react-native'
import type { Theme, LabelsOf } from '@unspoken/vessel-ui-core'
import { keyName, metaName } from '@unspoken/vessel-ui-core/internal'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, mono, pstate, ui, useT, rad, px, sized } from './base'
import { useLoop } from './motion'
import { ring } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

const NONE: string[] = []
const PRETTY: Record<string, string> = {
  Control: 'Ctrl',
  ' ': 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
}

function Keycap({ t, k }: { t: Theme; k: string }) {
  return (
    <View
      style={sized(t, {
        minHeight: 30,
        minWidth: 30,
        paddingHorizontal: 9,
        borderRadius: rad(t, 9),
        backgroundColor: t.s3,
        borderBottomWidth: 2,
        borderBottomColor: t.outline,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Text style={sized(t, { ...mono(700), fontSize: 13, color: t.on })}>{k}</Text>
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
  icon: IconSource
  label: string
  disabled?: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      {...a11yProps({ label }, disabled)}
      disabled={disabled}
      onPress={onPress}
      style={(s) =>
        sized(t, {
          width: 36,
          height: 36,
          borderRadius: rad(t, 18),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pstate(s).hovered && !disabled ? t.s3 : 'transparent',
        })
      }
    >
      {(s) => <Icon name={icon} size={px(t, 19)} color={pstate(s).hovered ? t.on : t.onVar} />}
    </Pressable>
  )
}

/** Shortcut recorder: a 52 pad; tap to arm (crit ring + pulsing dot), keys show as keycaps, a conflict draws a
 * --vsl-warn ring + note. Armed, Esc cancels and Tab leaves. Re-record and clear live inside the pad. It hears the keyboard in a browser only: on a phone,
 * where React Native passes no key presses on, it shows the combo and can clear it. */
export function ShortcutRecorder({
  combo: comboProp,
  defaultCombo = NONE,
  conflict,
  disabled,
  onChange: onChangeProp,
  labels: own,
  t: tp,
  ...box
}: {
  /** The keys (controlled). Leave out, optionally with `defaultCombo`, and it keeps them itself. */
  combo?: string[]
  defaultCombo?: string[]
  conflict?: string
  disabled?: boolean
  onChange?: (combo: string[]) => void
  labels?: LabelsOf<'shortcutRecorder'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('shortcutRecorder', own)
  const t = useT(tp)
  const [combo, setCombo] = useControlled(comboProp, defaultCombo, onChangeProp)
  const put = useLatest(setCombo)
  // On a phone nothing would ever be heard: the combo is only shown, and cleared.
  const deaf = Platform.OS !== 'web'
  const [rec, setRec] = useState(false)
  // Turned off while it listens, it is not armed when it comes back.
  if (disabled && rec) setRec(false)
  const [mods, setMods] = useState<string[]>([])
  const pulse = useLoop(600, rec, true, 0, { native: true })
  useEffect(() => {
    if (!rec || deaf || typeof document === 'undefined') return
    const held = (e: KeyboardEvent) =>
      [
        e.ctrlKey && 'Ctrl',
        e.altKey && 'Alt',
        e.shiftKey && 'Shift',
        e.metaKey && (labels.meta ?? metaName(navigator.platform)),
      ].filter(Boolean) as string[]
    const onKey = (e: KeyboardEvent) => {
      const m = held(e)
      const off = () => {
        setRec(false)
        setMods([])
      }
      // As on the web: Tab leaves and Esc cancels, neither is recorded.
      if (e.key === 'Tab') return off()
      e.preventDefault()
      if (e.repeat) return // the key that armed it, still held
      if (e.key === 'Escape' && !m.length) return off()
      if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph', 'OS'].includes(e.key)) return setMods(m)
      put.current([...m, keyName(e, PRETTY)])
      off()
    }
    // A modifier let go leaves the hint: the keys shown are the keys held.
    const onUp = (e: KeyboardEvent) => setMods(held(e))
    document.addEventListener('keydown', onKey)
    document.addEventListener('keyup', onUp)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('keyup', onUp)
    }
  }, [rec, deaf, put, labels.meta])
  const start = () => {
    if (disabled || deaf) return
    setRec(true)
    setMods([])
  }
  const caps = (ks: string[]) =>
    ks.map((k, i) => (
      <View key={`${k}-${i}`} style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 5 })}>
        {i > 0 ? <Text style={sized(t, { ...ui(400), fontSize: 13, color: t.onVar })}>+</Text> : null}
        <Keycap t={t} k={k} />
      </View>
    ))
  const pad: ViewStyle = {
    minHeight: 52,
    borderRadius: rad(t, 16),
    backgroundColor: t.s2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...ring(t, conflict ? t.warn : rec && t.crit, 12, 6),
    opacity: disabled ? 0.4 : 1,
  }
  return (
    <View {...handleProps(box)} style={[sized(t, { gap: 7, alignSelf: 'stretch' }), boxStyle(box)]}>
      {rec || combo.length ? (
        // Not a button: it holds some.
        <View role="group" accessibilityLabel={combo.length ? combo.join('+') : labels.listening} style={sized(t, pad)}>
          {rec ? (
            <>
              <Animated.View
                style={sized(t, {
                  width: 10,
                  height: 10,
                  borderRadius: rad(t, 5),
                  backgroundColor: t.crit,
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }),
                })}
              />
              <View
                style={sized(t, {
                  flex: 1,
                  minWidth: 0,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  overflow: 'hidden',
                })}
              >
                {caps(mods)}
                <Text numberOfLines={1} style={sized(t, { ...ui(400), fontSize: 14, color: t.onVar })}>
                  {mods.length ? labels.pressKey : labels.listening}
                </Text>
              </View>
              <PadBtn
                t={t}
                icon="close"
                label={labels.cancel}
                onPress={() => {
                  setRec(false)
                  setMods([])
                }}
              />
            </>
          ) : combo.length ? (
            <>
              <View
                style={sized(t, {
                  flex: 1,
                  minWidth: 0,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  overflow: 'hidden',
                })}
              >
                {caps(combo)}
              </View>
              {deaf ? null : (
                <PadBtn t={t} icon="refresh" label={labels.rerecord} disabled={disabled} onPress={start} />
              )}
              <PadBtn t={t} icon="close" label={labels.clear} disabled={disabled} onPress={() => setCombo([])} />
            </>
          ) : null}
        </View>
      ) : (
        <Pressable
          {...a11yProps({ label: labels.record }, disabled || deaf)}
          disabled={disabled || deaf}
          onPress={start}
          style={sized(t, pad)}
        >
          <Icon name="keyboard" size={px(t, 20)} color={t.onVar} />
          <Text style={sized(t, { flex: 1, ...ui(400), fontSize: 14, color: t.onVar })}>{labels.idle}</Text>
          {!disabled && !deaf ? (
            <Text style={sized(t, { ...ui(700), fontSize: 13, color: t.primary })}>{labels.record}</Text>
          ) : null}
        </Pressable>
      )}
      {conflict ? (
        <View style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 5 })}>
          <Icon name="warning" filled size={px(t, 15)} color={t.warn} />
          <Text style={sized(t, { ...ui(400), fontSize: 12, color: t.warn })}>{conflict}</Text>
        </View>
      ) : null}
    </View>
  )
}
