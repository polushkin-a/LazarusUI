// RN twins of web/components/check and multiselect — Check, MultiSelect.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import { Pressable, Text, View } from 'react-native'
import type { Theme, LabelsOf } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, mono, pstate, ui, useT, rad, px, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** The box alone, drawn: for a row that is the checkbox itself. */
export function CheckBox({
  t,
  on,
  mixed,
  required,
  root = {},
}: {
  t: Theme
  on: boolean
  mixed?: boolean
  required?: boolean
  root?: StyleProps
}) {
  const fill = on || !!mixed
  return (
    <View
      {...handleProps(root)}
      style={[
        sized(t, {
          width: 22,
          height: 22,
          borderRadius: rad(t, 6),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: fill ? t.primary : 'transparent',
          borderWidth: fill ? 0 : 2,
          borderColor: required ? t.crit : t.onVar,
        }),
        boxStyle(root),
      ]}
    >
      {fill ? <Icon name={mixed ? 'remove_bold' : 'check_bold'} size={px(t, 17)} color={t.onPrimary} /> : null}
    </View>
  )
}

/** Checkbox: a 22 box, an outline ring that fills with a check, or with a bar when `mixed`. Given `on` alone it is only
 * drawn, for a row that is the checkbox itself; with `onChange`, a `label` or its own state it can be pressed. */
export function Check({
  on: onProp,
  defaultOn = false,
  mixed,
  required,
  onChange,
  label,
  disabled,
  t: tp,
  ...frame
}: {
  /** Controlled state; leave out (with `defaultOn`) for an uncontrolled checkbox. */
  on?: boolean
  defaultOn?: boolean
  /** Some-but-not-all: a bar instead of the check. */
  mixed?: boolean
  /** Rings it in the critical colour while off. */
  required?: boolean
  /** Fires with the new state. */
  onChange?: (on: boolean) => void
  /** Text after the box. */
  label?: string
  disabled?: boolean
  t?: Theme
} & Pick<ControlFrameProps, 'aria-label' | 'error' | 'helper'> &
  StyleProps) {
  const t = useT(tp)
  const [on, setOn] = useControlled(onProp, defaultOn, onChange)
  if (!onChange && !label && onProp !== undefined) {
    const { 'aria-label': _, error: _e, helper: _h, ...root } = frame
    return <CheckBox {...{ t, on, mixed, required, root }} />
  }
  return (
    <ControlFrame t={t} props={frame} inline>
      {({ handle, style }) => (
        <Pressable
          {...a11yProps(
            { role: 'checkbox', label: frame['aria-label'] ?? label, state: { checked: mixed ? 'mixed' : on } },
            disabled,
          )}
          accessibilityHint={frame.error ?? frame.helper}
          disabled={disabled}
          hitSlop={10}
          onPress={() => setOn(!on)}
          {...handle}
          style={[
            sized(t, {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              alignSelf: 'flex-start',
              opacity: disabled ? 0.45 : 1,
            }),
            style,
          ]}
        >
          <CheckBox {...{ t, on, mixed, required }} />
          {label ? (
            <Text style={sized(t, { flexShrink: 1, ...ui(400), fontSize: 14, color: t.on })}>{label}</Text>
          ) : null}
        </Pressable>
      )}
    </ControlFrame>
  )
}

export interface MultiOption {
  value: string
  label: string
  sub?: string
  current?: boolean
  /** A glyph before the label. */
  icon?: IconSource
  disabled?: boolean
}

const NONE: string[] = []

/** MultiSelect: an --vsl-s2 card with a "Select all" header row + checkbox item rows. "Select all" is about the options
 * in the list: a chosen value that isn't among them (a filtered list) stays chosen. */
export function MultiSelect({
  options,
  value,
  defaultValue = NONE,
  onChange,
  labels: own,
  disabled,
  t: tp,
  ...frame
}: {
  options: MultiOption[]
  /** Selected values (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled list. */
  value?: string[]
  defaultValue?: string[]
  /** Fires with the whole new selection, after a row flips or after "Select all", which picks every option listed (or,
   * when all are on, clears them). */
  onChange?: (value: string[]) => void
  /** `count` is the right side of the header row. */
  labels?: LabelsOf<'multiSelect'>
  disabled?: boolean
  t?: Theme
} & ControlFrameProps &
  StyleProps) {
  const labels = useLabels('multiSelect', own)
  const t = useT(tp)
  const [selected, setSelected] = useControlled(value, defaultValue, onChange)
  const has = (i: MultiOption) => selected.includes(i.value)
  const free = options.filter((i) => !i.disabled)
  const all = free.length > 0 && free.every(has)
  const some = options.some(has)
  const flipAll = () => {
    const rest = selected.filter((v) => !free.some((i) => i.value === v))
    setSelected(all ? rest : [...rest, ...free.map((i) => i.value)])
  }
  const flip = (v: string) => setSelected(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v])
  const row = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
  } as const
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle, style, a11y }) => (
        <View
          role="group"
          {...a11y}
          {...handle}
          style={[
            sized(t, {
              borderRadius: rad(t, 16),
              backgroundColor: t.s2,
              paddingVertical: 4,
              alignSelf: 'stretch',
              opacity: disabled ? 0.45 : 1,
            }),
            style,
          ]}
        >
          <Pressable
            {...a11yProps(
              { role: 'checkbox', state: { checked: all ? true : some ? 'mixed' : false } },
              disabled || !free.length,
            )}
            disabled={disabled || !free.length}
            onPress={flipAll}
            style={sized(t, { ...row, minHeight: 44, borderBottomWidth: 1, borderBottomColor: t.outline })}
          >
            <CheckBox t={t} on={all} mixed={some && !all} />
            <Text style={sized(t, { flexShrink: 1, ...ui(700), fontSize: 14, color: t.on })}>{labels.all}</Text>
            <Text style={sized(t, { marginStart: 'auto', ...mono(400), fontSize: 12, color: t.onVar })}>
              {labels.count(options.filter(has).length, options.length)}
            </Text>
          </Pressable>
          {options.map((i) => (
            <Pressable
              key={i.value}
              {...a11yProps({ role: 'checkbox', state: { checked: has(i) } }, disabled || i.disabled)}
              disabled={disabled || i.disabled}
              onPress={() => flip(i.value)}
              style={(s) =>
                sized(t, {
                  ...row,
                  minHeight: 52,
                  opacity: i.disabled && !disabled ? 0.45 : 1,
                  backgroundColor: pstate(s).hovered && !disabled && !i.disabled ? t.s3 : 'transparent',
                })
              }
            >
              <CheckBox t={t} on={has(i)} />
              {i.icon ? <Icon name={i.icon} size={px(t, 19)} color={t.onVar} /> : null}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={sized(t, { ...ui(600), fontSize: 14, color: t.on })}>{i.label}</Text>
                {i.sub ? <Text style={sized(t, { ...ui(400), fontSize: 11.5, color: t.onVar })}>{i.sub}</Text> : null}
              </View>
              {i.current ? (
                <Text
                  style={sized(t, {
                    ...ui(700),
                    fontSize: 11,
                    color: t.ok,
                    backgroundColor: t.okC,
                    paddingVertical: 2,
                    paddingHorizontal: 8,
                    borderRadius: rad(t, 8),
                    overflow: 'hidden',
                  })}
                >
                  {labels.inUse}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      )}
    </ControlFrame>
  )
}
