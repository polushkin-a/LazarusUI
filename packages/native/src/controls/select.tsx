// RN twin of web/components/select — Select. A 44px --vsl-s2 pill that opens an --vsl-s1
// options sheet below it (in flow, like the DOM): primary text + check on the selected row, group headers,
// icons, hints, disabled rows, an in-sheet search, an error / helper line and an optional Browse square.
import { useControlled, useLabels, useOpen } from '@vessel-ui/core/react'
import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import type { Theme, LabelsOf } from '@vessel-ui/core'
import { matchesText } from '@vessel-ui/core/internal'
import { Icon } from '../icons/Icon'
import { a11yProps, pstate, ui, useT, rad, px, sized } from './base'
import { BARE_INPUT, Caption, FieldNote } from './fieldbox'
import { OptionList, OptionSheet, type SelectOption } from './options'
import { boxStyle, handleProps, type StyleProps } from '../system'

export type { SelectOption } from './options'

export function Select({
  value: valueProp,
  defaultValue = '',
  placeholder = '',
  options,
  onChange: onChangeProp,
  label,
  required,
  disabled,
  error,
  helper,
  searchable,
  onBrowse,
  'aria-label': ariaLabel,
  labels: own,
  open: openProp,
  defaultOpen,
  onOpenChange,
  t: tp,
  ...box
}: {
  /** Selected value (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled select. */
  value?: string
  defaultValue?: string
  placeholder?: string
  options: SelectOption[]
  /** Fires with the picked option's value. */
  onChange?: (v: string) => void
  /** Text above the pill, and its accessible name. */
  label?: string
  /** Adds a red `*` after the label. */
  required?: boolean
  disabled?: boolean
  /** Red message below the pill: replaces the helper. */
  error?: string
  /** Grey hint below. */
  helper?: string
  /** Show a filter box inside the sheet: it finds every typed word in the label or `sub`, with or without accents. */
  searchable?: boolean
  /** Adds a Browse square that calls this. */
  onBrowse?: () => void
  /** Accessible name of the field (else the label or the placeholder). */
  'aria-label'?: string
  /** Whether the list is open (controlled); leave out and the field keeps it itself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Its texts. */
  labels?: LabelsOf<'select'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('select', own)
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue, onChangeProp)
  // A height sizes the field, not the root: the sheet and the error line below it are inside the root too.
  const { height, ...rest } = boxStyle(box)
  const h = typeof height === 'number' ? height : px(t, 44)
  const root = h === height ? rest : { ...rest, height }
  const [open, setOpen] = useOpen(openProp, defaultOpen, onOpenChange)
  const [q, setQ] = useState('')
  const current = options.find((o) => o.value === value)
  const shown = searchable && q ? options.filter((o) => matchesText(`${o.label} ${o.sub ?? ''}`, q)) : options
  const isOpen = open && !disabled
  // Closed, by a press or by the app, the list forgets what was searched.
  if (!isOpen && q) setQ('')
  const close = () => setOpen(false)
  const pick = (o: SelectOption) => {
    onChange(o.value)
    close()
  }
  return (
    <View {...handleProps(box)} style={[{ opacity: disabled ? 0.45 : 1, alignSelf: 'stretch' }, root]}>
      {label ? (
        <View style={sized(t, { marginBottom: 7 })}>
          <Caption t={t} label={label} required={required} />
        </View>
      ) : null}
      <View style={sized(t, { flexDirection: 'row', gap: 8 })}>
        <Pressable
          {...a11yProps(
            {
              role: 'combobox',
              label: [ariaLabel ?? label ?? placeholder, current?.label].filter(Boolean).join(', '),
              state: { expanded: isOpen },
            },
            disabled,
          )}
          accessibilityHint={error ?? helper}
          disabled={disabled}
          onPress={() => setOpen(!open)}
          style={(s) => ({
            minHeight: h,
            ...sized(t, {
              flex: 1,
              minWidth: 0,
              borderRadius: rad(t, 14),
              backgroundColor: !disabled && pstate(s).hovered ? t.s3 : t.s2,
              borderWidth: 2,
              borderColor: error ? t.crit : isOpen ? t.primary : 'transparent',
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 12,
              gap: 10,
            }),
          })}
        >
          {current?.icon ? <Icon name={current.icon} size={px(t, 18)} color={t.onVar} /> : null}
          <Text
            numberOfLines={1}
            style={sized(t, { flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: current ? t.on : t.onVar })}
          >
            {current ? current.label : placeholder}
          </Text>
          <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>
            <Icon name="expand_more" size={px(t, 22)} color={t.onVar} />
          </View>
        </Pressable>
        {onBrowse ? (
          <Pressable
            {...a11yProps({ label: labels.browse }, disabled)}
            disabled={disabled}
            onPress={onBrowse}
            style={(s) => ({
              minHeight: h,
              ...sized(t, {
                width: 44,
                borderRadius: rad(t, 14),
                backgroundColor: pstate(s).hovered ? t.primary : t.s3,
                alignItems: 'center',
                justifyContent: 'center',
              }),
            })}
          >
            {(s) => <Icon name="folder_open" size={px(t, 21)} color={pstate(s).hovered ? t.onPrimary : t.on} />}
          </Pressable>
        ) : null}
      </View>
      {isOpen ? (
        <OptionSheet t={t}>
          {searchable ? (
            <View
              style={sized(t, {
                margin: 4,
                marginBottom: 6,
                minHeight: 36,
                borderRadius: rad(t, 12),
                backgroundColor: t.s2,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingHorizontal: 14,
              })}
            >
              <Icon name="search" size={px(t, 18)} color={t.onVar} />
              <TextInput
                autoFocus
                value={q}
                placeholder={labels.search}
                accessibilityLabel={labels.search}
                placeholderTextColor={t.onVar}
                onChangeText={setQ}
                style={sized(t, { flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: t.on, ...BARE_INPUT })}
              />
            </View>
          ) : null}
          <OptionList t={t} options={shown} value={value} onPick={pick} empty={labels.empty} />
        </OptionSheet>
      ) : null}
      {error || helper ? (
        <View style={sized(t, { marginTop: 7 })}>
          <FieldNote t={t} error={error} helper={helper} />
        </View>
      ) : null}
    </View>
  )
}
