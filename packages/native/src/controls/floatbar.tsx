// RN twin of web/components/floatbar — FloatingTabBar (canon §03; colours as ScrollableTabs). A 64·r32 --vsl-s2 pill;
// the selected tab grows to fit its label and a --vsl-pc indicator slides under it on a spring (the canon's 430ms
// --vsl-sp-def); others are 56 icon-only and lift to --vsl-s3 on hover.
import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, pstate, ui, useT } from './base'
import { boxStyle, type StyleProps } from '../system'

const PAD = 6
const GAP = 4
const REST = 56
const expanded = (labelW: number) => 18 + 23 + 6 + labelW + 18
// ≈ --vsl-sp-def: settles in ~430ms with a ~1.5% overshoot
const SPRING = { stiffness: 260, damping: 24, mass: 1, useNativeDriver: false } as const

export function FloatingTabBar({
  options,
  value,
  onChange,
  t: tp,
  ...box
}: {
  options: { value: string; label: string; icon: string; disabled?: boolean }[]
  value: string
  onChange: (v: string) => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [labelW, setLabelW] = useState<Record<string, number>>({})
  const widths = options.map((it) => (it.value === value ? expanded(labelW[it.value] ?? 0) : REST))
  const at = options.findIndex((it) => it.value === value)
  const left = PAD + widths.slice(0, Math.max(0, at)).reduce((s, w) => s + w + GAP, 0)

  // one animated width per tab + the indicator's left/width, all springing to the targets above
  const anim = useRef<Record<string, Animated.Value>>({}).current
  const ind = useRef({ left: new Animated.Value(left), width: new Animated.Value(widths[at] ?? REST) }).current
  const widthOf = (it: { value: string }, i: number) => (anim[it.value] ??= new Animated.Value(widths[i] ?? REST))
  const key = widths.join(',')
  useEffect(() => {
    Animated.parallel([
      ...options.map((it, i) => Animated.spring(widthOf(it, i), { ...SPRING, toValue: widths[i] ?? REST })),
      Animated.spring(ind.left, { ...SPRING, toValue: left }),
      Animated.spring(ind.width, { ...SPRING, toValue: widths[at] ?? REST }),
    ]).start()
  }, [key, left])

  return (
    <View
      accessibilityRole="tablist"
      style={[
        { borderRadius: 32, backgroundColor: t.s2, flexDirection: 'row', alignSelf: 'flex-start' },
        boxStyle(box),
      ]}
    >
      {/* The indicator is placed by PAD and GAP, so the tabs keep both here, whatever the caller puts on the root. */}
      <View style={{ height: 64, padding: PAD, flexDirection: 'row', gap: GAP }}>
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
            style={{ position: 'absolute', opacity: 0, left: -9999, ...ui(700), fontSize: 14 }}
          >
            {it.label}
          </Text>
        ))}
        {at >= 0 ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: PAD,
              height: 52,
              borderRadius: 26,
              backgroundColor: t.pc,
              left: ind.left,
              width: ind.width,
            }}
          />
        ) : null}
        {options.map((it, i) => {
          const sel = it.value === value
          return (
            <Animated.View key={it.value} style={{ width: widthOf(it, i), height: 52 }}>
              <Pressable
                {...a11yProps({ role: 'tab', label: it.label, state: { selected: sel } }, it.disabled)}
                disabled={it.disabled}
                onPress={() => onChange(it.value)}
                style={(s) => ({
                  flex: 1,
                  borderRadius: 26,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: sel ? 'flex-start' : 'center',
                  gap: 6,
                  paddingHorizontal: sel ? 18 : 16.5,
                  overflow: 'hidden',
                  backgroundColor: !sel && pstate(s).hovered ? t.s3 : 'transparent',
                  opacity: it.disabled ? 0.4 : 1,
                })}
              >
                {(s) => {
                  const fg = sel ? t.onPc : pstate(s).hovered ? t.on : t.onVar
                  return (
                    <>
                      <Icon name={it.icon} size={23} color={fg} />
                      {sel ? (
                        // no shrink/wrap: the growing tab clips the label instead (like the DOM's nowrap)
                        <Text style={{ ...ui(700), fontSize: 14, color: fg, flexShrink: 0 }}>{it.label}</Text>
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
