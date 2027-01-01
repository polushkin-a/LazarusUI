// RN twin of the web Toast.
import { useLabels, useLatest } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Animated, AppState, Easing, Pressable, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { clamp, runsOut } from '@unspoken/vessel-ui-core/internal'
import { Icon, type IconSource } from '../icons/Icon'
import { hasUiThread } from './motion'
import { a11yProps, InToastRegion, isRtl, pstate, ui, useT, rad, px, sized } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

export type ToastTone = 'info' | 'ok' | 'warn' | 'crit'

/** The app is in the background: nobody reads a message there. */
const useAway = () =>
  useSyncExternalStore(
    (tell) => {
      const sub = AppState.addEventListener('change', tell)
      return () => sub?.remove()
    },
    () => AppState.currentState === 'background',
    () => false,
  )

/** Toast: an --vsl-s3 card bordered by level, icon chip, title + text, an action, close, and a progress bar. */
export function Toast({
  tone = 'info',
  title,
  text,
  icon,
  progress = 1,
  auto: runs,
  duration = 5,
  hideProgress,
  action,
  onClose,
  labels: own,
  t: tp,
  ...box
}: {
  tone?: ToastTone
  title: string
  text?: string
  /** Leading icon (default per tone). */
  icon?: IconSource
  /** Bar fill 0–1 when not `auto`. */
  progress?: number
  /** Run the bar down over `duration` seconds, then call `onClose`. A finger or pointer on the toast pauses it. */
  auto?: boolean
  /** Seconds an `auto` toast stays; `Infinity` until it is closed. Default 5. */
  duration?: number
  /** Hide the bar. */
  hideProgress?: boolean
  action?: { label: string; onClick: () => void }
  /** Shows ✕ when given. */
  onClose?: () => void
  /** `close` names ✕. */
  labels?: LabelsOf<'toast'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('toast', own)
  const auto = runs && runsOut(duration)
  const t = useT(tp)
  const l = {
    info: { ring: t.primary, chipBg: t.pc, chipFg: t.onPc, icon: 'info' },
    ok: { ring: t.ok, chipBg: t.okC, chipFg: t.ok, icon: 'check_circle' },
    warn: { ring: t.warn, chipBg: t.warnC, chipFg: t.warn, icon: 'warning' },
    crit: { ring: t.crit, chipBg: t.critC, chipFg: t.crit, icon: 'error' },
  }[tone]
  // The `auto` countdown: the share of `duration` left survives re-renders and pauses (WCAG 2.2.1 — a finger or
  // pointer on the toast holds it, so its text and action can be read and reached). The bar only shows it.
  const drain = useRef(new Animated.Value(1)).current
  const left = useRef(1)
  const [touched, setHeld] = useState(false)
  const held = useAway() || touched
  // Bumped when the time is up: a toast that stays (a queue shows its next message in it) gets a full countdown again.
  const [round, setRound] = useState(0)
  const close = useLatest(onClose)
  // With nobody to close it the bar runs down once.
  const closes = !!onClose
  useEffect(() => {
    left.current = 1
  }, [duration])
  useEffect(() => {
    if (!auto || held) return
    const total = duration * 1000
    const from = left.current
    const t0 = Date.now()
    drain.setValue(from)
    const run = { toValue: 0, duration: from * total, easing: Easing.linear, useNativeDriver: hasUiThread() }
    const a = Animated.timing(drain, run)
    a.start()
    let up = false
    const id = closes
      ? setTimeout(() => {
          up = true
          left.current = 1
          setRound((n) => n + 1)
          close.current?.()
        }, from * total)
      : undefined
    return () => {
      a.stop()
      clearTimeout(id)
      if (!up) left.current = Math.max(0, from - (Date.now() - t0) / total)
    }
  }, [auto, duration, held, drain, round, close, closes])
  const hold = (on: boolean) => () => setHeld(on)
  const urgent = tone === 'crit' || tone === 'warn'
  const quiet = useContext(InToastRegion)
  const bar = auto
    ? { transform: [{ scaleX: drain }], transformOrigin: isRtl() ? 'right' : 'left' }
    : { width: `${clamp(progress * 100, 0, 100)}%` as const }
  return (
    <View
      accessibilityRole={urgent && !quiet ? 'alert' : undefined}
      accessibilityLiveRegion={quiet ? undefined : urgent ? 'assertive' : 'polite'}
      onTouchStart={hold(true)}
      onTouchEnd={hold(false)}
      onTouchCancel={hold(false)}
      onPointerEnter={hold(true)}
      onPointerLeave={hold(false)}
      {...handleProps(box)}
      style={[
        sized(t, {
          width: 340,
          maxWidth: '100%',
          borderRadius: rad(t, 20),
          backgroundColor: t.s3,
          borderWidth: 1.5,
          borderColor: l.ring,
          overflow: 'hidden',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 12 },
          shadowOpacity: 0.22,
          shadowRadius: 16,
          elevation: 8,
        }),
        boxStyle(box),
      ]}
    >
      <View
        style={sized(t, {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 12,
          paddingTop: 12,
          paddingRight: 8,
          paddingBottom: 10,
          paddingLeft: 12,
        })}
      >
        <View
          style={sized(t, {
            width: 34,
            height: 34,
            borderRadius: rad(t, 12),
            backgroundColor: l.chipBg,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Icon name={icon ?? l.icon} filled size={px(t, 20)} color={l.chipFg} />
        </View>
        {/* The words and the action beside them, or under them when they would get no room. */}
        <View
          style={sized(t, {
            flex: 1,
            minWidth: 0,
            alignSelf: 'stretch',
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: 12,
            rowGap: 4,
          })}
        >
          <View
            style={[
              sized(t, { minWidth: 0, alignSelf: 'flex-start', paddingTop: 1 }),
              { flexGrow: 1, flexShrink: 1, flexBasis: px(t, 140) },
            ]}
          >
            <Text style={sized(t, { ...ui(700), fontSize: 14.5, letterSpacing: -0.15, color: t.on })}>{title}</Text>
            {text ? (
              <Text style={sized(t, { ...ui(400), fontSize: 12.5, lineHeight: 17.5, color: t.onVar, marginTop: 2 })}>
                {text}
              </Text>
            ) : null}
          </View>
          {action ? (
            <Pressable
              {...a11yProps()}
              hitSlop={7}
              onPress={action.onClick}
              style={(s) =>
                sized(t, {
                  minHeight: 30,
                  paddingHorizontal: 10,
                  borderRadius: rad(t, 15),
                  justifyContent: 'center',
                  backgroundColor: pstate(s).hovered ? t.s2 : 'transparent',
                })
              }
            >
              <Text style={sized(t, { ...ui(700), fontSize: 13, color: t.primary })}>{action.label}</Text>
            </Pressable>
          ) : null}
        </View>
        {onClose ? (
          <Pressable
            {...a11yProps({ label: labels.close })}
            hitSlop={7}
            onPress={onClose}
            style={(s) =>
              sized(t, {
                width: 30,
                height: 30,
                borderRadius: rad(t, 15),
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pstate(s).hovered ? t.s2 : 'transparent',
              })
            }
          >
            {(s) => <Icon name="close" size={px(t, 18)} color={pstate(s).hovered ? t.on : t.onVar} />}
          </Pressable>
        ) : null}
      </View>
      {hideProgress ? null : (
        <View
          style={sized(t, {
            height: 3,
            marginHorizontal: 14,
            marginBottom: 10,
            borderRadius: rad(t, 2),
            backgroundColor: t.track,
            overflow: 'hidden',
          })}
        >
          <Animated.View style={[sized(t, { height: 3, borderRadius: rad(t, 2), backgroundColor: l.ring }), bar]} />
        </View>
      )}
    </View>
  )
}
