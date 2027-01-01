// RN twin of web/components/accordion — Accordion.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, isText, pstate, ui, useT, rad, px, sized } from './base'
import { hasUiThread, useReducedMotion } from './motion'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface AccordionItem {
  value: string
  title: string
  sub?: string
  icon?: IconSource
  /** Text, or your own views. */
  content: ReactNode
  disabled?: boolean
}

/** The part that opens: its content is measured, so its height can run from 0 to the content's own. */
function Panel({
  open,
  settled,
  v,
  children,
}: {
  open: boolean
  settled: boolean
  v: Animated.Value
  children: ReactNode
}) {
  const [h, setH] = useState<number>()
  // The start: an item open from the beginning takes its natural height until it is measured.
  const [born] = useState(open)
  const free = h === undefined && born
  const height = free ? undefined : v.interpolate({ inputRange: [0, 1], outputRange: [0, h ?? 0] })
  return (
    <Animated.View
      aria-hidden={!open}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      // Clipped only while it moves: a menu in open content may stick out.
      style={{ height, overflow: settled ? 'visible' : 'hidden' }}
    >
      <View
        onLayout={(e) => {
          const next = e.nativeEvent.layout.height
          if (next) setH(next)
        }}
        style={free ? null : { position: 'absolute', top: 0, left: 0, right: 0 }}
      >
        {children}
      </View>
    </Animated.View>
  )
}

function Item({ it, open, onToggle, t }: { it: AccordionItem; open: boolean; onToggle: () => void; t: Theme }) {
  // The height, which moves what is under it, and the arrow, which a phone's UI thread turns.
  const v = useRef(new Animated.Value(open ? 1 : 0)).current
  const turn = useRef(new Animated.Value(open ? 1 : 0)).current
  const still = useReducedMotion()
  // Closed content stays mounted (a form in it keeps its values); `display: none` keeps the keyboard out of it.
  const [shown, setShown] = useState(open)
  if (open && !shown) setShown(true)
  // Open and done moving.
  const [settled, setSettled] = useState(open)
  if (!open && settled) setSettled(false)
  useEffect(() => {
    const how = { toValue: open ? 1 : 0, duration: still ? 0 : 260, easing: Easing.out(Easing.cubic) }
    const a = Animated.parallel([
      Animated.timing(v, { ...how, useNativeDriver: false }),
      Animated.timing(turn, { ...how, useNativeDriver: hasUiThread() }),
    ])
    a.start(({ finished }) => {
      if (!finished) return
      if (open) setSettled(true)
      else setShown(false)
    })
    return () => a.stop()
  }, [open, still, v, turn])
  return (
    <View style={sized(t, { borderRadius: rad(t, 18), backgroundColor: t.s2, opacity: it.disabled ? 0.45 : 1 })}>
      <Pressable
        {...a11yProps({ label: [it.title, it.sub].filter(Boolean).join(', '), state: { expanded: open } }, it.disabled)}
        disabled={it.disabled}
        onPress={onToggle}
        style={(s) =>
          sized(t, {
            minHeight: 52,
            paddingVertical: 10,
            paddingHorizontal: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            borderRadius: rad(t, 18),
            backgroundColor: !it.disabled && (pstate(s).hovered || s.pressed) ? t.s3 : 'transparent',
          })
        }
      >
        {it.icon ? <Icon name={it.icon} size={px(t, 20)} color={t.onVar} /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={sized(t, { ...ui(700), fontSize: 14, color: t.on })}>{it.title}</Text>
          {it.sub ? <Text style={sized(t, { ...ui(400), fontSize: 12, color: t.onVar })}>{it.sub}</Text> : null}
        </View>
        <Animated.View
          style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}
        >
          <Icon name="expand_more" size={px(t, 20)} color={t.onVar} />
        </Animated.View>
      </Pressable>
      <Panel open={open} settled={settled} v={v}>
        <View
          style={sized(t, {
            display: shown ? 'flex' : 'none',
            paddingTop: 2,
            paddingHorizontal: 14,
            paddingBottom: 14,
          })}
        >
          {isText(it.content) ? (
            <Text style={sized(t, { ...ui(400), fontSize: 13, lineHeight: 19.5, color: t.onVar })}>{it.content}</Text>
          ) : (
            it.content
          )}
        </View>
      </Panel>
    </View>
  )
}

/** Accordion: rows that open to show their content — one at a time, or several with `multiple`. */
export function Accordion({
  items,
  value,
  defaultValue = [],
  onChange,
  multiple,
  t: tp,
  ...box
}: {
  items: AccordionItem[]
  /** Values of the open items; leave out for an uncontrolled accordion. */
  value?: string[]
  /** The open items at the start (uncontrolled). */
  defaultValue?: string[]
  onChange?: (open: string[]) => void
  /** Let several items stay open. By default opening one closes the other. */
  multiple?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [open, setOpen] = useControlled(value, defaultValue, onChange)
  const toggle = (v: string) => {
    if (open.includes(v)) setOpen(open.filter((o) => o !== v))
    else setOpen(multiple ? [...open, v] : [v])
  }
  return (
    <View {...handleProps(box)} style={[sized(t, { alignSelf: 'stretch', gap: 8 }), boxStyle(box)]}>
      {items.map((it) => (
        <Item key={it.value} it={it} t={t} open={open.includes(it.value)} onToggle={() => toggle(it.value)} />
      ))}
    </View>
  )
}
