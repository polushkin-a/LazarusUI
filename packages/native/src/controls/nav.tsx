// RN twin of web/components/nav — Segmented, Tabs, Chip, RadioGroup.
import { Animated, Pressable, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, Squish, ui, useT, rad } from './base'
import { useSprung } from './motion'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface SegOption {
  value: string
  label?: string
  icon?: IconSource
  /** Accessible name for an icon-only option. */
  title?: string
  disabled?: boolean
}

/** Segmented control: a --vsl-s2 track; the selected option lifts to --vsl-s1. */
export function Segmented({
  options,
  value,
  onChange,
  size = options.every((o) => !o.label) ? 36 : 40,
  disabled,
  t: tp,
  ...box
}: {
  options: SegOption[]
  value: string
  onChange: (v: string) => void
  /** Track height. Default 40, or 36 with icons alone. */
  size?: number
  disabled?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <View
      accessibilityRole="radiogroup"
      {...ariaState({ disabled: !!disabled })}
      pointerEvents={disabled ? 'none' : 'auto'}
      {...handleProps(box)}
      style={[
        {
          opacity: disabled ? 0.4 : 1,
          height: size,
          padding: 3,
          borderRadius: rad(t, Math.round(size / 2)),
          backgroundColor: t.s2,
          flexDirection: 'row',
          gap: 2,
          alignSelf: 'flex-start',
        },
        boxStyle(box),
      ]}
    >
      {options.map((o) => {
        const sel = o.value === value
        const fg = sel ? t.on : t.onVar
        return (
          <Pressable
            key={o.value}
            {...a11yProps(
              { role: 'radio', label: o.label ? undefined : o.title, state: { checked: sel } },
              disabled || o.disabled,
            )}
            disabled={disabled || o.disabled}
            onPress={() => onChange(o.value)}
            style={(s) => ({
              height: '100%',
              paddingHorizontal: o.label ? 14 : 0,
              width: o.label ? undefined : 30,
              borderRadius: rad(t, (size - 6) / 2),
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              backgroundColor: sel ? t.s1 : pstate(s).hovered ? t.s3 : 'transparent',
              opacity: o.disabled ? 0.4 : 1,
              ...(sel
                ? {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.18,
                    shadowRadius: 3,
                    elevation: 1,
                  }
                : null),
            })}
          >
            {o.icon ? <Icon name={o.icon} filled={sel} size={18} color={fg} /> : null}
            {o.label ? <Text style={{ ...ui(sel ? 700 : 600), fontSize: 13.5, color: fg }}>{o.label}</Text> : null}
          </Pressable>
        )
      })}
    </View>
  )
}

export interface TabOption {
  value: string
  label: string
  badge?: number
  disabled?: boolean
}

/** Tabs: a pill track; the selected tab lifts to --vsl-s1, optional count badge. */
export function Tabs({
  options,
  value,
  onChange,
  t: tp,
  ...box
}: {
  options: TabOption[]
  value: string
  onChange: (v: string) => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <View
      accessibilityRole="tablist"
      {...handleProps(box)}
      style={[
        {
          height: 36,
          padding: 3,
          borderRadius: rad(t, 18),
          backgroundColor: t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          alignSelf: 'flex-start',
        },
        boxStyle(box),
      ]}
    >
      {options.map((o) => {
        const sel = o.value === value
        return (
          <Pressable
            key={o.value}
            {...a11yProps({ role: 'tab', state: { selected: sel } }, o.disabled)}
            disabled={o.disabled}
            onPress={() => onChange(o.value)}
            style={{
              height: 30,
              paddingHorizontal: 14,
              borderRadius: rad(t, 15),
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: sel ? t.s1 : 'transparent',
              opacity: o.disabled ? 0.4 : 1,
            }}
          >
            {(s) => (
              <>
                <Text style={{ ...ui(600), fontSize: 13, color: sel || pstate(s).hovered ? t.on : t.onVar }}>
                  {o.label}
                </Text>
                {o.badge ? (
                  <View
                    style={{
                      height: 18,
                      minWidth: 18,
                      paddingHorizontal: 5,
                      borderRadius: rad(t, 9),
                      backgroundColor: t.crit,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ ...mono(700), fontSize: 11, color: t.onStatus }}>{o.badge}</Text>
                  </View>
                ) : null}
              </>
            )}
          </Pressable>
        )
      })}
    </View>
  )
}

/** Chip: an outlined filter pill; fills --vsl-pc and squares a touch when selected. */
export function Chip({
  label,
  icon,
  count,
  selected,
  disabled,
  onClick,
  t: tp,
  ...box
}: {
  label: string
  icon?: IconSource
  count?: number
  selected?: boolean
  disabled?: boolean
  onClick?: () => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <Squish
      box={box}
      scale={0.96}
      disabled={disabled}
      a11y={{ role: 'togglebutton', state: selected === undefined ? undefined : { checked: selected } }}
      onPress={onClick}
      style={({ hovered }) => ({
        height: 36,
        // the outline takes room of its own here: the label stays put when the selected chip drops it
        paddingHorizontal: selected ? 14 : 12.5,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: rad(t, selected ? 10 : 18),
        backgroundColor: selected ? t.pc : hovered ? t.s2 : 'transparent',
        borderWidth: selected ? 0 : 1.5,
        borderColor: t.outline,
        opacity: disabled ? 0.4 : 1,
      })}
    >
      {({ hovered }) => {
        const fg = selected ? t.onPc : hovered ? t.on : t.onVar
        return (
          <>
            {icon ? <Icon name={icon} size={17} color={fg} /> : null}
            <Text style={{ ...ui(selected ? 700 : 600), fontSize: 13.5, color: fg }}>{label}</Text>
            {count != null ? (
              <Text style={{ ...mono(600), fontSize: 11.5, color: selected ? t.onPc : t.onVar }}>{count}</Text>
            ) : null}
          </>
        )
      }}
    </Squish>
  )
}

/** Radio: a 22 ring whose dot springs 0→1 on select. */
function RadioRing({ t, sel, lit }: { t: Theme; sel: boolean; lit?: boolean }) {
  const scale = useSprung(sel ? 1 : 0)
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: sel ? t.primary : t.onVar,
        backgroundColor: lit && !sel ? t.s3 : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.primary, transform: [{ scale }] }}
      />
    </View>
  )
}

export interface RadioOption {
  value: string
  label: string
  sub?: string
  disabled?: boolean
}

export function RadioGroup({
  options,
  value,
  onChange,
  cards,
  t: tp,
  ...box
}: {
  options: RadioOption[]
  value: string
  onChange: (v: string) => void
  cards?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <View accessibilityRole="radiogroup" {...handleProps(box)} style={[{ gap: cards ? 8 : 4 }, boxStyle(box)]}>
      {options.map((o) => {
        const sel = o.value === value
        return (
          <Pressable
            key={o.value}
            {...a11yProps(
              { role: 'radio', label: o.sub ? `${o.label}, ${o.sub}` : undefined, state: { checked: sel } },
              o.disabled,
            )}
            disabled={o.disabled}
            onPress={() => onChange(o.value)}
            style={(s) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: cards ? 12 : 10,
              opacity: o.disabled ? 0.4 : 1,
              alignSelf: cards ? 'stretch' : 'flex-start',
              ...(cards
                ? {
                    height: 56,
                    borderRadius: rad(t, 16),
                    paddingLeft: 12,
                    paddingRight: 14,
                    backgroundColor: pstate(s).hovered ? t.s3 : t.s2,
                    // outside the card; not an outline, which is the browser's focus ring
                    boxShadow: sel ? `0 0 0 2px ${t.primary}` : 'none',
                  }
                : { paddingVertical: 4 }),
            })}
          >
            {(s) => (
              <>
                <RadioRing t={t} sel={sel} lit={!cards && !o.disabled && pstate(s).hovered} />
                {cards ? (
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ ...ui(700), fontSize: 14, color: t.on }}>{o.label}</Text>
                    {o.sub ? <Text style={{ ...ui(400), fontSize: 12, color: t.onVar }}>{o.sub}</Text> : null}
                  </View>
                ) : (
                  <Text style={{ ...ui(400), fontSize: 14, color: t.on }}>{o.label}</Text>
                )}
              </>
            )}
          </Pressable>
        )
      })}
    </View>
  )
}
