// RN twin of web/components/toastregion — ToastRegion.
import type { IconSource } from '../icons/Icon'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { type ReactNode, useEffect, useRef, useSyncExternalStore } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native'
import type { Theme, Toaster, ToastItem } from '@unspoken/vessel-ui-core'
import { TOAST_EXIT_MS } from '@unspoken/vessel-ui-core/internal'
import { InToastRegion, px, useT } from './base'
import { hasUiThread, useReducedMotion } from './motion'
import { Toast } from './toast'
import { useToastOutlet } from './toastOutlet'
import { useInsets } from '../theme/insets'
import { boxStyle, handleProps, type StyleProps } from '../system'

export type ToastPlacement = 'top-start' | 'top' | 'top-end' | 'bottom-start' | 'bottom' | 'bottom-end'

// From a style sheet: react-native-web writes a plain style object inline, where `box-none` is no CSS value.
const touch = StyleSheet.create({ through: { pointerEvents: 'box-none' } })

/** One toast on its way in, in its place, or on its way out; the others move up as it folds. */
function Slot({ t: tp, up, leaving, children }: { t?: Theme; up: boolean; leaving: boolean; children: ReactNode }) {
  const gap = px(useT(tp), 10)
  const v = useRef(new Animated.Value(0)).current
  // Its height, which moves the others, on a value of its own: the rest runs on a phone's UI thread.
  const fold = useRef(new Animated.Value(1)).current
  const h = useRef(0)
  const still = useReducedMotion()
  useEffect(() => {
    const how = {
      toValue: leaving ? 0 : 1,
      duration: still ? 0 : leaving ? TOAST_EXIT_MS : 240,
      easing: Easing.out(Easing.cubic),
    }
    const a = Animated.parallel([
      Animated.timing(v, { ...how, useNativeDriver: hasUiThread() }),
      Animated.timing(fold, { ...how, useNativeDriver: false }),
    ])
    a.start()
    return () => a.stop()
  }, [leaving, still, v, fold])
  return (
    <Animated.View
      style={{
        maxWidth: '100%',
        opacity: v,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [up ? -24 : 24, 0] }) }],
      }}
    >
      <Animated.View
        onLayout={(e) => {
          if (!leaving) h.current = e.nativeEvent.layout.height
        }}
        style={
          leaving && {
            height: fold.interpolate({ inputRange: [0, 1], outputRange: [0, h.current] }),
            overflow: 'hidden',
            pointerEvents: 'none',
          }
        }
      >
        <View style={up ? { paddingBottom: gap } : { paddingTop: gap }}>{children}</View>
      </Animated.View>
    </Animated.View>
  )
}

/**
 * ToastRegion: draws the toasts of a `createToaster()` queue over the screen. Put it once, last in the app's root view,
 * and call `toaster.show(…)` from anywhere. While a Dialog or a Drawer is open, the toasts stand over it. `inset`
 * keeps it off the edges, on top of the `insets` of the VesselProvider.
 */
export function ToastRegion({
  toaster,
  placement = 'bottom',
  labels,
  inset = 16,
  t,
  ...box
}: {
  /** The queue it draws, made once with `createToaster()`. */
  toaster: Toaster
  /** Where on the screen. Default `bottom`. */
  placement?: ToastPlacement
  /** `close` names each toast's ✕. */
  labels?: LabelsOf<'toast'>
  /** Distance to the edges of the screen, inside the safe area. Default 16. */
  inset?: number
  t?: Theme
} & StyleProps) {
  const safe = useInsets()
  const toasts = useSyncExternalStore(toaster.subscribe, toaster.get, toaster.get)
  // iOS has no live regions: each new message is announced once.
  const said = useRef(new Set<string>())
  useEffect(() => {
    if (Platform.OS !== 'ios') return
    const now = new Set(toasts.map((i) => `${i.id}-${i.version}`))
    for (const i of toasts)
      if (!said.current.has(`${i.id}-${i.version}`))
        AccessibilityInfo.announceForAccessibility([i.title, i.text].filter(Boolean).join('. '))
    said.current = now
  }, [toasts])
  const up = placement.startsWith('top')
  const edge = placement.endsWith('start') ? 'flex-start' : placement.endsWith('end') ? 'flex-end' : 'center'
  const toast = (i: ToastItem) => (
    <Toast
      // A replaced toast starts its countdown over.
      key={i.version}
      tone={i.tone}
      title={i.title}
      text={i.text}
      icon={i.icon as IconSource | undefined}
      auto={i.duration !== null && !i.leaving}
      duration={i.duration ?? undefined}
      hideProgress={i.duration === null}
      action={
        i.action && {
          label: i.action.label,
          onClick: () => {
            // Closed first: the action may show the next toast under the same id ("Retry" → "Sending…").
            toaster.close(i.id)
            i.action?.onClick()
          },
        }
      }
      onClose={() => toaster.close(i.id)}
      labels={labels}
      t={t}
    />
  )
  return useToastOutlet(
    // On the page from the start, so a message that arrives is announced (Android, the web).
    <View
      accessibilityLiveRegion={toasts.some((i) => i.tone === 'crit' || i.tone === 'warn') ? 'assertive' : 'polite'}
      {...handleProps(box)}
      style={[
        {
          position: 'absolute',
          left: inset + safe.left,
          right: inset + safe.right,
          zIndex: 1300,
          elevation: 24,
          alignItems: edge,
          flexDirection: up ? 'column-reverse' : 'column',
        },
        up ? { top: inset + safe.top } : { bottom: inset + safe.bottom },
        boxStyle(box),
        touch.through,
      ]}
    >
      <InToastRegion.Provider value>
        {toasts.map((i) => (
          <Slot key={i.id} t={t} up={up} leaving={i.leaving}>
            {toast(i)}
          </Slot>
        ))}
      </InToastRegion.Provider>
    </View>,
  )
}
