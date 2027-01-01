// RN twin of web/components/radio — RadioGroup.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { Animated, Pressable, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { a11yProps, ariaState, pstate, ui, useT, rad, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { useSprung } from './motion'
import type { StyleProps } from '../system'

/** Radio: a 22 ring whose dot springs 0→1 on select. */
function RadioRing({ t, sel, lit }: { t: Theme; sel: boolean; lit?: boolean }) {
  const scale = useSprung(sel ? 1 : 0)
  return (
    <View
      style={sized(t, {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: sel ? t.primary : t.onVar,
        backgroundColor: lit && !sel ? t.s3 : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Animated.View
        style={sized(t, { width: 10, height: 10, borderRadius: 5, backgroundColor: t.primary, transform: [{ scale }] })}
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
  value: valueProp,
  defaultValue = '',
  onChange: onChangeProp,
  cards,
  row,
  disabled,
  t: tp,
  ...frame
}: {
  options: RadioOption[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled group. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Each option as an --vsl-s2 card with a second line. */
  cards?: boolean
  /** Lay options out in a row (wrapping) instead of a column. */
  row?: boolean
  /** Disable every option. */
  disabled?: boolean
  t?: Theme
} & ControlFrameProps &
  StyleProps) {
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue, onChangeProp)
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle, style, a11y }) => (
        <View
          accessibilityRole="radiogroup"
          {...ariaState({ disabled: !!disabled })}
          {...a11y}
          {...handle}
          style={[
            cards
              ? sized(t, { gap: 8 })
              : row
                ? sized(t, { flexDirection: 'row', flexWrap: 'wrap', gap: 16 })
                : sized(t, { gap: 4 }),
            { opacity: disabled ? 0.4 : 1 },
            style,
          ]}
        >
          {options.map((o) => {
            const sel = o.value === value
            const off = disabled || o.disabled
            return (
              <Pressable
                key={o.value}
                {...a11yProps(
                  { role: 'radio', label: o.sub ? `${o.label}, ${o.sub}` : undefined, state: { checked: sel } },
                  off,
                )}
                disabled={off}
                onPress={() => sel || onChange(o.value)}
                style={(s) =>
                  sized(t, {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: cards ? 12 : 10,
                    opacity: o.disabled && !disabled ? 0.4 : 1,
                    alignSelf: cards ? 'stretch' : 'flex-start',
                    maxWidth: '100%',
                    ...(cards
                      ? {
                          minHeight: 56,
                          paddingVertical: 8,
                          borderRadius: rad(t, 16),
                          paddingLeft: 12,
                          paddingRight: 14,
                          backgroundColor: pstate(s).hovered && !off ? t.s3 : t.s2,
                          // outside the card; not an outline, which is the browser's focus ring
                          boxShadow: sel ? `0 0 0 2px ${t.primary}` : 'none',
                        }
                      : { paddingVertical: 4 }),
                  })
                }
              >
                {(s) => (
                  <>
                    <RadioRing t={t} sel={sel} lit={!cards && !off && pstate(s).hovered} />
                    {cards ? (
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={sized(t, { ...ui(700), fontSize: 14, color: t.on })}>{o.label}</Text>
                        {o.sub ? (
                          <Text style={sized(t, { ...ui(400), fontSize: 12, color: t.onVar })}>{o.sub}</Text>
                        ) : null}
                      </View>
                    ) : (
                      <Text style={sized(t, { flexShrink: 1, ...ui(400), fontSize: 14, color: t.on })}>{o.label}</Text>
                    )}
                  </>
                )}
              </Pressable>
            )
          })}
        </View>
      )}
    </ControlFrame>
  )
}
