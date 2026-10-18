// RN twin of web/components/files + shortcut — PathField, DropArea, ShortcutRecorder (canon: Ref - Components
// §17–§19). A phone has no file drag-and-drop or global keyboard: the drop states are driven by props
// (`dragOver` / `state`) and Browse / onClick open the platform picker; the recorder listens to the keyboard on
// react-native-web only.
import { useEffect, useState } from 'react'
import { Animated, Platform, Pressable, Text, View } from 'react-native'
import type { Theme } from '@lazarus-ui/core'
import { Icon } from '../icons/Icon'
import { mono, pstate, ui, useLoop, useT } from './base'

function ErrLine({ t, children }: { t: Theme; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon name="error" size={15} color={t.crit} />
      <Text style={{ ...ui(400), fontSize: 12, color: t.crit }}>{children}</Text>
    </View>
  )
}

/** Path field: a 44px pill (folder glyph + path) + a 44px Browse square. */
export function PathField({
  value,
  placeholder = 'Choose a folder',
  glyph = 'folder',
  error,
  dragOver,
  onBrowse,
  t: tp,
}: {
  value: string
  placeholder?: string
  glyph?: string
  error?: string
  dragOver?: boolean
  onBrowse?: () => void
  /** Web DOM only — accepted for API parity, unused on RN (no file drag-and-drop). */
  onDropPath?: (path: string) => void
  t?: Theme
}) {
  const t = useT(tp)
  const over = !!dragOver
  return (
    <View style={{ gap: 7, alignSelf: 'stretch' }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View
          style={{
            flex: 1,
            minWidth: 0,
            height: 44,
            borderRadius: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingLeft: 10,
            paddingRight: 12,
            backgroundColor: over ? t.pc : t.s2,
            borderWidth: over ? 1.5 : 2,
            borderStyle: over ? 'dashed' : 'solid',
            borderColor: over ? t.primary : error ? t.crit : 'transparent',
          }}
        >
          <Icon name={glyph} size={20} color={error ? t.crit : t.onVar} />
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              minWidth: 0,
              ...(value ? mono(400) : ui(400)),
              fontSize: value ? 12.5 : 14,
              color: value ? t.on : t.onVar,
            }}
          >
            {over ? 'Drop a folder here' : value || placeholder}
          </Text>
        </View>
        <Pressable
          onPress={onBrowse}
          style={(s) => ({
            width: 44,
            height: 44,
            borderRadius: 14,
            backgroundColor: pstate(s).hovered ? t.primary : t.s3,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          {(s) => <Icon name="folder_open" size={21} color={pstate(s).hovered ? t.onPrimary : t.on} />}
        </Pressable>
      </View>
      {error ? <ErrLine t={t}>{error}</ErrLine> : null}
    </View>
  )
}

export type DropState = 'idle' | 'over' | 'uploading' | 'success' | 'error' | 'disabled'
// Icon per state (uploading shows none — the bar carries it); its colour comes from dropIconColor.
const DROP_ICON: Partial<Record<DropState, string>> = {
  idle: 'upload_file',
  over: 'download',
  success: 'check_circle',
  error: 'error',
  disabled: 'upload_file',
}
const dropIconColor = (t: Theme, s: DropState) =>
  s === 'over' ? t.onPc : s === 'success' ? t.ok : s === 'error' ? t.crit : t.onVar

/** Drop area: a 150px dashed zone (state drives border + tint). On RN a tap (`onClick`) opens the picker. */
export function DropArea({
  state,
  title,
  sub,
  progress = 0,
  onClick,
  t: tp,
}: {
  state?: DropState
  title?: string
  sub?: React.ReactNode
  progress?: number
  /** Web DOM only — accepted for API parity, unused on RN. */
  onFiles?: (files: FileList) => void
  onClick?: () => void
  t?: Theme
}) {
  const t = useT(tp)
  const s: DropState = state ?? 'idle'
  const c = {
    idle: { bd: t.outline, bg: 'transparent', fg: t.on },
    over: { bd: t.primary, bg: t.pc, fg: t.onPc },
    uploading: { bd: t.outline, bg: 'transparent', fg: t.on },
    success: { bd: t.ok, bg: t.okC, fg: t.on },
    error: { bd: t.crit, bg: t.critC, fg: t.on },
    disabled: { bd: t.outline, bg: 'transparent', fg: t.on },
  }[s]
  const ic = DROP_ICON[s]
  const head = title ?? (s === 'over' ? 'Release to install' : 'Drop a plugin')
  const subText =
    sub ??
    (s === 'idle' ? (
      <>
        folder · .zip · .streamDeckPlugin · or <Text style={{ ...ui(700), color: t.primary }}>browse</Text>
      </>
    ) : null)
  return (
    <Pressable
      disabled={s === 'disabled'}
      onPress={onClick}
      style={{
        height: 150,
        borderRadius: 22,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: c.bg,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: c.bd,
        opacity: s === 'disabled' ? 0.4 : 1,
        transform: [{ scale: s === 'over' ? 1.02 : 1 }],
        alignSelf: 'stretch',
      }}
    >
      {ic ? <Icon name={ic} size={s === 'over' ? 32 : 30} color={dropIconColor(t, s)} /> : null}
      <Text style={{ ...ui(700), fontSize: s === 'uploading' ? 13.5 : 14.5, color: c.fg, textAlign: 'center' }}>
        {head}
      </Text>
      {s === 'uploading' ? (
        <>
          <View
            style={{
              alignSelf: 'stretch',
              height: 6,
              borderRadius: 3,
              backgroundColor: t.track,
              overflow: 'hidden',
              marginTop: 6,
            }}
          >
            <View
              style={{
                height: '100%',
                width: `${Math.max(0, Math.min(100, progress * 100))}%`,
                borderRadius: 3,
                backgroundColor: t.primary,
              }}
            />
          </View>
          <Text style={{ ...mono(400), fontSize: 12, color: t.onVar }}>{Math.round(progress * 100)}%</Text>
        </>
      ) : subText ? (
        <Text style={{ ...ui(400), fontSize: 12, color: s === 'over' ? c.fg : t.onVar, textAlign: 'center' }}>
          {subText}
        </Text>
      ) : null}
    </Pressable>
  )
}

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

function PadBtn({ t, icon, onPress }: { t: Theme; icon: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={(s) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pstate(s).hovered ? t.s3 : 'transparent',
      })}
    >
      {(s) => <Icon name={icon} size={19} color={pstate(s).hovered ? t.on : t.onVar} />}
    </Pressable>
  )
}

/** Shortcut recorder: a 52 pad; tap to arm (crit ring + pulsing dot), keys show as keycaps, a conflict draws a
 * --warn ring + note. Re-record and clear live inside the pad. */
export function ShortcutRecorder({
  combo,
  conflict,
  disabled,
  onChange,
  t: tp,
}: {
  combo: string[]
  conflict?: string
  disabled?: boolean
  onChange: (combo: string[]) => void
  t?: Theme
}) {
  const t = useT(tp)
  const [rec, setRec] = useState(false)
  const [mods, setMods] = useState<string[]>([])
  const pulse = useLoop(600, rec, true)
  useEffect(() => {
    if (!rec || Platform.OS !== 'web' || typeof document === 'undefined') return
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault()
      const m = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Win'].filter(
        Boolean,
      ) as string[]
      if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return setMods(m)
      onChange([...m, (PRETTY[e.key] ?? e.key).toUpperCase()])
      setRec(false)
      setMods([])
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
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
  return (
    <View style={{ gap: 6, alignSelf: 'stretch' }}>
      <Pressable
        disabled={disabled || rec || combo.length > 0}
        onPress={start}
        style={{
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
        }}
      >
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
                {mods.length ? '+ press a key…' : 'Listening… press a combo'}
              </Text>
            </View>
            <PadBtn
              t={t}
              icon="close"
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
            <PadBtn t={t} icon="refresh" onPress={start} />
            <PadBtn t={t} icon="close" onPress={() => onChange([])} />
          </>
        ) : (
          <>
            <Icon name="keyboard" size={20} color={t.onVar} />
            <Text style={{ flex: 1, ...ui(400), fontSize: 14, color: t.onVar }}>Click, then press keys</Text>
            {!disabled ? (
              <Text style={{ ...ui(700), fontSize: 13, color: t.primary, marginRight: 2 }}>Record</Text>
            ) : null}
          </>
        )}
      </Pressable>
      {conflict ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="warning" size={15} color={t.warn} />
          <Text style={{ ...ui(400), fontSize: 12, color: t.warn }}>{conflict}</Text>
        </View>
      ) : null}
    </View>
  )
}
