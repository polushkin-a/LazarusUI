// RN twin of web/components/chip — Chip.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import { Pressable, Text, View } from 'react-native'
import type { LabelsOf, Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, Squish, ui, useT, rad, px, sized } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** Chip: an outlined filter pill; fills --vsl-pc and squares a touch when selected. */
export function Chip({
  label,
  icon,
  count,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  disabled,
  onClick,
  onRemove,
  labels: own,
  t: tp,
  ...box
}: {
  label: string
  icon?: IconSource
  /** A count after the label. */
  count?: number
  /** On: filled, toggled. Controlled; leave out (with `defaultSelected`) for a chip that toggles itself. */
  selected?: boolean
  defaultSelected?: boolean
  /** Fires with the new state when a toggle chip is pressed. */
  onSelectedChange?: (selected: boolean) => void
  disabled?: boolean
  onClick?: () => void
  /** Adds a trailing ✕ button that calls this (an input chip). The chip then is two buttons side by side. */
  onRemove?: () => void
  /** `remove` names the ✕ button. */
  labels?: LabelsOf<'chip'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('chip', own)
  const t = useT(tp)
  // A toggle chip when either `selected` or `defaultSelected` is given; otherwise a plain action chip.
  const toggles = selectedProp !== undefined || defaultSelected !== undefined
  const [selected, setSelected] = useControlled(selectedProp, !!defaultSelected, onSelectedChange)
  const press = () => {
    onClick?.()
    if (toggles) setSelected(!selected)
  }
  const a11y = toggles ? ({ role: 'togglebutton', state: { checked: selected } } as const) : {}
  const look = (hovered: boolean) =>
    ({
      minHeight: 36,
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
    }) as const
  const content = (hovered: boolean) => {
    const fg = selected ? t.onPc : hovered ? t.on : t.onVar
    return (
      <>
        {icon ? <Icon name={icon} size={px(t, 17)} color={fg} /> : null}
        <Text style={sized(t, { flexShrink: 1, ...ui(selected ? 700 : 600), fontSize: 13.5, color: fg })}>{label}</Text>
        {count != null ? (
          <Text style={sized(t, { ...mono(600), fontSize: 11.5, color: selected ? t.onPc : t.onVar })}>{count}</Text>
        ) : null}
      </>
    )
  }
  if (!onRemove)
    return (
      <Squish
        box={box}
        scale={0.96}
        disabled={disabled}
        a11y={a11y}
        onPress={press}
        style={({ hovered }) => sized(t, look(hovered))}
      >
        {({ hovered }) => content(hovered)}
      </Squish>
    )
  // Two buttons side by side (never one inside the other): the chip's action, if any, and the ✕.
  const main = { flexShrink: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6 } as const
  return (
    <View
      role="group"
      {...ariaState({ disabled: !!disabled })}
      {...handleProps(box)}
      style={[sized(t, look(false)), sized(t, { paddingEnd: selected ? 8 : 6.5 }), boxStyle(box)]}
    >
      {toggles || onClick ? (
        <Pressable {...a11yProps(a11y, disabled)} disabled={disabled} onPress={press} style={sized(t, main)}>
          {(s) => content(pstate(s).hovered && !disabled)}
        </Pressable>
      ) : (
        <View style={sized(t, main)}>{content(false)}</View>
      )}
      <Pressable
        {...a11yProps({ label: labels.remove(label) }, disabled)}
        disabled={disabled}
        hitSlop={8}
        onPress={onRemove}
        style={(s) =>
          sized(t, {
            width: 22,
            height: 22,
            borderRadius: rad(t, 11),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pstate(s).hovered && !disabled ? t.s3 : 'transparent',
          })
        }
      >
        <Icon name="close" size={px(t, 16)} color={selected ? t.onPc : t.onVar} />
      </Pressable>
    </View>
  )
}
