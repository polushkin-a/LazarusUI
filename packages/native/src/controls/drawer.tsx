// RN twin of web/components/drawer — Drawer.
import { useLabels, useLatest } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { clamp } from '@unspoken/vessel-ui-core/internal'
import { isRtl, isText, NO_SELECT, ui, useT, rad, px, sized } from './base'
import { hasUiThread, SPRING, springTo, useReducedMotion } from './motion'
import { IconButton } from './buttons'
import { ToastOutlet } from './toastOutlet'
import { insetPadding, useInsets } from '../theme/insets'
import { boxStyle, handleProps, type StyleProps } from '../system'

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

/**
 * Drawer: a modal panel that slides in from an edge — a menu, filters, details; `side="bottom"` is a sheet. Its head
 * can be dragged back to the edge to close it. It stays mounted until it has slid out.
 */
export function Drawer({
  open,
  onClose,
  side = 'end',
  title,
  children,
  footer,
  dismissible = true,
  hideClose,
  labels: own,
  'aria-label': label,
  t: tp,
  ...box
}: {
  open: boolean
  /** Android's back, ✕, a press on the scrim and a drag ask for this; set `open` to false in it. */
  onClose: () => void
  /** The edge it comes from; `start` and `end` follow the writing direction. Default `end`. */
  side?: 'start' | 'end' | 'bottom'
  /** The heading, which also names the drawer; without it give an `aria-label`. */
  title?: string
  /** The part that scrolls: text, or your own views. */
  children?: ReactNode
  /** A row under the content that stays in sight, for buttons. */
  footer?: ReactNode
  /** Close on a press on the scrim and on a drag. Default true. */
  dismissible?: boolean
  /** Hide ✕, when the content closes the drawer itself. */
  hideClose?: boolean
  /** `close` names ✕. */
  labels?: LabelsOf<'drawer'>
  'aria-label'?: string
  t?: Theme
} & StyleProps) {
  const labels = useLabels('drawer', own)
  const t = useT(tp)
  const still = useReducedMotion()
  const { width, height } = useWindowDimensions()
  const safe = useInsets()
  // 0 — out of the window · 1 — in its place.
  const v = useRef(new Animated.Value(0)).current
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)
  const sheet = side === 'bottom'
  const [size, setSize] = useState(sheet ? height : px(t, 360) + safe.left + safe.right) // measured below: until then, enough to be out
  useEffect(() => {
    // In on a spring; out quickly, since whatever comes next waits for it.
    const a =
      open && !still
        ? Animated.spring(v, { ...SPRING[sheet ? 'def' : 'slow'], toValue: 1, useNativeDriver: hasUiThread() })
        : Animated.timing(v, {
            toValue: open ? 1 : 0,
            duration: still ? 0 : 240,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: hasUiThread(),
          })
    a.start(({ finished }) => finished && !open && setMounted(false))
    return () => a.stop()
  }, [open, sheet, still, v])

  // Which way is out: down, or towards the edge it came from.
  const right = (side === 'end') !== isRtl()
  const sign = sheet || right ? 1 : -1
  const live = useLatest({ size, sign, sheet, still, dismissible, open, onClose })
  const back = () => springTo(v, 1, live.current.sheet ? 'def' : 'slow', live.current.still)
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => {
        const l = live.current
        const [along, across] = l.sheet ? [g.dy, g.dx] : [g.dx, g.dy]
        return l.dismissible && l.open && along * l.sign > 6 && Math.abs(along) > Math.abs(across)
      },
      onPanResponderMove: (_, g) => {
        const l = live.current
        // Closed by the parent under the finger: it is on its way out, and the drag has no more say in that.
        if (!l.open) return
        v.setValue(clamp(1 - ((l.sheet ? g.dy : g.dx) * l.sign) / l.size, 0, 1))
      },
      onPanResponderRelease: (_, g) => {
        const l = live.current
        if (!l.open) return
        const moved = ((l.sheet ? g.dy : g.dx) * l.sign) / l.size
        const speed = (l.sheet ? g.vy : g.vx) * l.sign
        // Back to its place, unless the parent closes it: then the way out goes on from here.
        back()
        if (moved > 0.35 || speed > 0.5) l.onClose()
      },
      onPanResponderTerminate: () => {
        if (live.current.open) back()
      },
    }),
  ).current

  if (!mounted) return null
  const paint = boxStyle(box)
  const out = v.interpolate({ inputRange: [0, 1], outputRange: [size * sign, 0] })
  const close = () => {
    if (open) onClose()
  }
  // The panel reaches the edges of the screen, its content keeps clear of the notch and the home indicator.
  const { top, bottom } = safe
  const beside = right ? { right: safe.right } : { left: safe.left }
  const widest = px(t, 640)
  const start = Math.max(0, (width - widest) / 2) // of a sheet, centred on a wide screen
  const shape = sheet
    ? {
        start,
        width: Math.min(width, widest),
        maxHeight: '100%' as const,
        ...insetPadding({ bottom, left: safe.left - start, right: safe.right - start }),
      }
    : {
        top: 0,
        ...(side === 'end' ? { end: 0 } : { start: 0 }),
        width: px(t, 360) + (right ? safe.right : safe.left),
        maxWidth: '100%' as const,
        ...insetPadding({ top, bottom, ...beside }),
      }
  const corner = sheet
    ? { borderTopLeftRadius: rad(t, 28), borderTopRightRadius: rad(t, 28) }
    : side === 'end'
      ? { borderTopStartRadius: rad(t, 28), borderBottomStartRadius: rad(t, 28) }
      : { borderTopEndRadius: rad(t, 28), borderBottomEndRadius: rad(t, 28) }
  return (
    <Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={close}>
      <AnimatedPressable
        accessible={false}
        tabIndex={-1}
        onPress={dismissible ? close : undefined}
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: t.scrim,
            opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
          },
        ]}
      />
      {/* The panel lies in what a keyboard leaves of the screen. */}
      <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <View pointerEvents="box-none" style={{ flex: 1, marginTop: sheet ? Math.max(48, top + 8) : 0 }}>
          <Animated.View
            {...handleProps(box)}
            accessibilityViewIsModal
            onAccessibilityEscape={close}
            role="group"
            aria-label={label ?? title}
            onLayout={(e) => setSize(sheet ? e.nativeEvent.layout.height : e.nativeEvent.layout.width)}
            style={[
              {
                position: 'absolute',
                bottom: 0,
                backgroundColor: t.s1,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 18 },
                shadowOpacity: 0.3,
                shadowRadius: 22,
                elevation: 16,
              },
              shape,
              sized(t, corner),
              paint,
              { transform: [sheet ? { translateY: out } : { translateX: out }] },
            ]}
          >
            {/* The spring takes it past its place: more of its own colour, out of the window, comes in at the edge. */}
            <View
              pointerEvents="none"
              style={[
                { position: 'absolute', backgroundColor: StyleSheet.flatten(paint)?.backgroundColor ?? t.s1 },
                sheet
                  ? { top: '100%', left: 0, right: 0, height: size }
                  : { top: 0, bottom: 0, width: size, [right ? 'left' : 'right']: '100%' },
              ]}
            />
            <View {...pan.panHandlers} style={NO_SELECT}>
              {sheet ? (
                <View
                  style={sized(t, {
                    alignSelf: 'center',
                    marginTop: 8,
                    width: 36,
                    height: 4,
                    borderRadius: rad(t, 2),
                    backgroundColor: t.outline,
                  })}
                />
              ) : null}
              {title || !hideClose ? (
                <View
                  style={sized(t, {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    minHeight: 40,
                    paddingTop: sheet ? 6 : 14,
                    paddingBottom: 8,
                    paddingStart: 20,
                    paddingEnd: 12,
                  })}
                >
                  <Text
                    accessibilityRole={title ? 'header' : undefined}
                    style={sized(t, {
                      flex: 1,
                      minWidth: 0,
                      ...ui(800),
                      fontSize: 18,
                      lineHeight: 23,
                      letterSpacing: -0.36,
                      color: t.on,
                    })}
                  >
                    {title}
                  </Text>
                  {hideClose ? null : <IconButton icon="close" size={40} title={labels.close} onClick={close} t={t} />}
                </View>
              ) : null}
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: sheet ? 0 : 1, flexShrink: 1 }}
              contentContainerStyle={sized(t, { paddingTop: 4, paddingHorizontal: 20, paddingBottom: 20 })}
            >
              {isText(children) ? (
                <Text style={sized(t, { ...ui(400), fontSize: 14, lineHeight: 20, color: t.on })}>{children}</Text>
              ) : (
                children
              )}
            </ScrollView>
            {footer ? (
              <View
                style={sized(t, {
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  gap: 8,
                  paddingVertical: 12,
                  paddingHorizontal: 20,
                  borderTopWidth: 1,
                  borderTopColor: t.outline,
                })}
              >
                {footer}
              </View>
            ) : null}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
      <ToastOutlet />
    </Modal>
  )
}
