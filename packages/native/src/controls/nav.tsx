// RN twins of web/components/segmented and tabs — Segmented, Tabs.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { Pressable, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, ui, useT, rad, px, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { Strip, useStrip } from './strip'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface SegOption {
  value: string
  label?: string
  icon?: IconSource
  /** Accessible name for an icon-only option. */
  title?: string
  disabled?: boolean
}

/** With `fullWidth` the options share the row; what doesn't fit scrolls either way. */
const share = (fullWidth?: boolean) => (fullWidth ? { flexGrow: 1, flexBasis: 0 } : null)

/** Segmented control: a --vsl-s2 track; the selected option lifts to --vsl-s1. */
export function Segmented({
  options,
  value: valueProp,
  defaultValue,
  onChange: onChangeProp,
  size = options.every((o) => !o.label) ? 36 : 40,
  disabled,
  fullWidth,
  t: tp,
  ...frame
}: {
  options: SegOption[]
  /** Controlled value; leave out (with `defaultValue`, else the first option) for an uncontrolled control. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Track height. Default 40, or 36 with icons alone. */
  size?: number
  disabled?: boolean
  /** Stretch: options share the row equally. */
  fullWidth?: boolean
  t?: Theme
} & ControlFrameProps &
  StyleProps) {
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChangeProp)
  const strip = useStrip(value)
  return (
    <ControlFrame t={t} props={frame} inline={!fullWidth}>
      {({ handle, style, a11y }) => (
        <View
          accessibilityRole="radiogroup"
          {...ariaState({ disabled: !!disabled })}
          pointerEvents={disabled ? 'none' : 'auto'}
          {...a11y}
          {...handle}
          style={[
            sized(t, {
              opacity: disabled ? 0.4 : 1,
              minHeight: size,
              borderRadius: rad(t, Math.round(size / 2)),
              backgroundColor: t.s2,
              overflow: 'hidden',
              alignSelf: fullWidth ? 'stretch' : 'flex-start',
              maxWidth: '100%',
            }),
            style,
          ]}
        >
          <Strip strip={strip} style={sized(t, { minHeight: size, padding: 3, gap: 2, flexGrow: 1 })}>
            {options.map((o) => {
              const sel = o.value === value
              const fg = sel ? t.on : t.onVar
              return (
                <Pressable
                  key={o.value}
                  {...strip.item(o.value)}
                  {...a11yProps(
                    { role: 'radio', label: o.label ? undefined : o.title, state: { checked: sel } },
                    disabled || o.disabled,
                  )}
                  disabled={disabled || o.disabled}
                  onPress={() => sel || onChange(o.value)}
                  style={(s) =>
                    sized(t, {
                      paddingHorizontal: o.label ? 14 : 0,
                      minWidth: o.label ? undefined : 30,
                      borderRadius: rad(t, (size - 6) / 2),
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      backgroundColor: sel ? t.s1 : pstate(s).hovered ? t.s3 : 'transparent',
                      opacity: o.disabled ? 0.4 : 1,
                      ...share(fullWidth),
                      ...(sel
                        ? {
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 1 },
                            shadowOpacity: 0.18,
                            shadowRadius: 3,
                            elevation: 1,
                          }
                        : null),
                    })
                  }
                >
                  {o.icon ? <Icon name={o.icon} filled={sel} size={px(t, 18)} color={fg} /> : null}
                  {o.label ? (
                    <Text numberOfLines={1} style={sized(t, { ...ui(sel ? 700 : 600), fontSize: 13.5, color: fg })}>
                      {o.label}
                    </Text>
                  ) : null}
                </Pressable>
              )
            })}
          </Strip>
        </View>
      )}
    </ControlFrame>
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
  value: valueProp,
  defaultValue,
  onChange: onChangeProp,
  fullWidth,
  t: tp,
  ...box
}: {
  options: TabOption[]
  /** Controlled value; leave out (with `defaultValue`, else the first tab) for uncontrolled tabs. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Tabs share the row equally. */
  fullWidth?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChangeProp)
  const strip = useStrip(value)
  return (
    <View
      accessibilityRole="tablist"
      {...handleProps(box)}
      style={[
        sized(t, {
          minHeight: 36,
          borderRadius: rad(t, 18),
          backgroundColor: t.s2,
          overflow: 'hidden',
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          maxWidth: '100%',
        }),
        boxStyle(box),
      ]}
    >
      <Strip strip={strip} style={sized(t, { minHeight: 36, padding: 3, gap: 2, flexGrow: 1 })}>
        {options.map((o) => {
          const sel = o.value === value
          return (
            <Pressable
              key={o.value}
              {...strip.item(o.value)}
              {...a11yProps({ role: 'tab', state: { selected: sel } }, o.disabled)}
              disabled={o.disabled}
              onPress={() => sel || onChange(o.value)}
              style={sized(t, {
                paddingHorizontal: 14,
                borderRadius: rad(t, 15),
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                backgroundColor: sel ? t.s1 : 'transparent',
                opacity: o.disabled ? 0.4 : 1,
                ...share(fullWidth),
              })}
            >
              {(s) => (
                <>
                  <Text
                    numberOfLines={1}
                    style={sized(t, { ...ui(600), fontSize: 13, color: sel || pstate(s).hovered ? t.on : t.onVar })}
                  >
                    {o.label}
                  </Text>
                  {o.badge ? (
                    <View
                      style={sized(t, {
                        minHeight: 18,
                        minWidth: 18,
                        paddingHorizontal: 5,
                        borderRadius: rad(t, 9),
                        backgroundColor: t.crit,
                        alignItems: 'center',
                        justifyContent: 'center',
                      })}
                    >
                      <Text style={sized(t, { ...mono(700), fontSize: 11, color: t.onStatus })}>{o.badge}</Text>
                    </View>
                  ) : null}
                </>
              )}
            </Pressable>
          )
        })}
      </Strip>
    </View>
  )
}
