// RN twin of web/components/floatbar — FloatingTabBar. A 64·r32 --vsl-s3 pill;
// the selected tab grows to fit its label and a --vsl-pc indicator slides under it on a spring (--vsl-sp-def, 430ms); others are 56 icon-only and turn --vsl-s2 on hover.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, pstate, ui, useT, rad, px, sized } from './base'
import { springTo, useReducedMotion } from './motion'
import { boxStyle, handleProps, type StyleProps } from '../system'

const PAD = 6
const GAP = 4
const REST = 56
/** An open tab without its label, whose width is measured. */
const OPEN = 18 + 23 + 6 + 18

export function FloatingTabBar({
  options,
  value: valueProp,
  defaultValue,
  onChange: onChangeProp,
  t: tp,
  ...box
}: {
  options: { value: string; label: string; icon: IconSource; disabled?: boolean }[]
  /** Controlled value; leave out (with `defaultValue`, else the first tab) for an uncontrolled bar. */
  value?: string
  defaultValue?: string
  /** Fires with the pressed tab, the selected one too: an app may go back to the top then. */
  onChange?: (v: string) => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChangeProp)
  const still = useReducedMotion()
  const [labelW, setLabelW] = useState<Record<string, number>>({})
  const rest = px(t, REST)
  const widths = options.map((it) => (it.value === value ? px(t, OPEN) + (labelW[it.value] ?? 0) : rest))
  const at = options.findIndex((it) => it.value === value)
  const left = px(t, PAD) + widths.slice(0, Math.max(0, at)).reduce((s, w) => s + w + px(t, GAP), 0)

  // one animated width per tab + the indicator's left/width, all springing to the targets above
  const anim = useRef<Record<string, Animated.Value>>({}).current
  const ind = useRef({ left: new Animated.Value(left), width: new Animated.Value(widths[at] ?? rest) }).current
  const widthOf = (it: { value: string }, i: number) => (anim[it.value] ??= new Animated.Value(widths[i] ?? rest))
  const key = widths.join(',')
  const opening = useRef<string | null>(value) // it opens in its place, its label measured: only a change springs
  useEffect(() => {
    const jump = still || opening.current === value
    if (opening.current !== value || labelW[value] !== undefined) opening.current = null
    options.forEach((it, i) => {
      springTo(widthOf(it, i), widths[i] ?? rest, 'def', jump, true)
    })
    springTo(ind.left, left, 'def', jump, true)
    springTo(ind.width, widths[at] ?? rest, 'def', jump, true)
  }, [key, left])

  return (
    <View
      accessibilityRole="tablist"
      {...handleProps(box)}
      style={[
        sized(t, { borderRadius: rad(t, 32), backgroundColor: t.s3, flexDirection: 'row', alignSelf: 'flex-start' }),
        boxStyle(box),
      ]}
    >
      {/* The indicator is placed by PAD and GAP, so the tabs keep both here, whatever the caller puts on the root. */}
      <View style={sized(t, { height: 64, padding: PAD, flexDirection: 'row', gap: GAP })}>
        {/* off-screen label measures */}
        {options.map((it) => (
          <Text
            key={`m-${it.value}`}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width
              setLabelW((m) => (m[it.value] === w ? m : { ...m, [it.value]: w }))
            }}
            style={sized(t, { position: 'absolute', opacity: 0, left: -9999, ...ui(700), fontSize: 14 })}
          >
            {it.label}
          </Text>
        ))}
        {at >= 0 ? (
          <Animated.View
            pointerEvents="none"
            style={sized(t, {
              position: 'absolute',
              top: PAD,
              height: 52,
              borderRadius: rad(t, 26),
              backgroundColor: t.pc,
              left: ind.left,
              width: ind.width,
            })}
          />
        ) : null}
        {options.map((it, i) => {
          const sel = it.value === value
          return (
            <Animated.View key={it.value} style={sized(t, { width: widthOf(it, i), height: 52 })}>
              <Pressable
                {...a11yProps({ role: 'tab', label: it.label, state: { selected: sel } }, it.disabled)}
                disabled={it.disabled}
                onPress={() => onChange(it.value)}
                style={(s) =>
                  sized(t, {
                    flex: 1,
                    borderRadius: rad(t, 26),
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: sel ? 'flex-start' : 'center',
                    gap: 6,
                    paddingHorizontal: sel ? 18 : 16.5,
                    overflow: 'hidden',
                    backgroundColor: !sel && pstate(s).hovered ? t.s2 : 'transparent',
                    opacity: it.disabled ? 0.4 : 1,
                  })
                }
              >
                {() => {
                  const fg = sel ? t.onPc : t.onVar
                  return (
                    <>
                      <Icon name={it.icon} filled={sel} size={px(t, 23)} color={fg} />
                      {sel ? (
                        // no shrink/wrap: the growing tab clips the label instead (like the DOM's nowrap)
                        <Text style={sized(t, { ...ui(700), fontSize: 14, color: fg, flexShrink: 0 })}>{it.label}</Text>
                      ) : null}
                    </>
                  )
                }}
              </Pressable>
            </Animated.View>
          )
        })}
      </View>
    </View>
  )
}
