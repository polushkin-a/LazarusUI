// RN twin of web/components/select — Select. A 44px --vsl-s2 pill that opens an --vsl-s1
// options sheet below it (in flow, like the DOM): primary text + check on the selected row, group headers,
// icons, hints, disabled rows, an in-sheet search, an error / helper line and an optional Browse square.
import { useLabels, useOpen } from '@vessel-ui/core/react'
import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import type { Theme, LabelsOf } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, pstate, ui, useT, rad } from './base'
import { NO_OUTLINE } from './fieldbox'
import { OptionList, OptionSheet, type SelectOption } from './options'
import { boxStyle, handleProps, type StyleProps } from '../system'

export type { SelectOption } from './options'

export function Select({
  value,
  placeholder,
  options,
  onChange,
  disabled,
  error,
  helper,
  searchable,
  onBrowse,
  'aria-label': label,
  labels: own,
  open: openProp,
  defaultOpen,
  onOpenChange,
  t: tp,
  ...box
}: {
  value: string
  placeholder: string
  options: SelectOption[]
  onChange: (v: string) => void
  disabled?: boolean
  error?: string
  /** Grey hint below. */
  helper?: string
  searchable?: boolean
  onBrowse?: () => void
  /** Accessible name of the field (else the placeholder). */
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
  // A height sizes the field, not the root: the sheet and the error line below it are inside the root too.
  const { height, ...rest } = boxStyle(box)
  const h = typeof height === 'number' ? height : 44
  const root = h === height ? rest : { ...rest, height }
  const [open, setOpen] = useOpen(openProp, defaultOpen, onOpenChange)
  const [q, setQ] = useState('')
  const current = options.find((o) => o.value === value)
  const shown = searchable && q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options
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
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable
          {...a11yProps(
            {
              role: 'combobox',
              label: [label ?? placeholder, current?.label].filter(Boolean).join(', '),
              state: { expanded: isOpen },
            },
            disabled,
          )}
          accessibilityHint={error ?? helper}
          disabled={disabled}
          onPress={() => setOpen(!open)}
          style={(s) => ({
            flex: 1,
            minWidth: 0,
            height: h,
            borderRadius: rad(t, 14),
            backgroundColor: !disabled && pstate(s).hovered ? t.s3 : t.s2,
            borderWidth: 2,
            borderColor: error ? t.crit : isOpen ? t.primary : 'transparent',
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 12,
            gap: 10,
          })}
        >
          {current?.icon ? <Icon name={current.icon} size={18} color={t.onVar} /> : null}
          <Text
            numberOfLines={1}
            style={{ flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: current ? t.on : t.onVar }}
          >
            {current ? current.label : placeholder}
          </Text>
          <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>
            <Icon name="expand_more" size={22} color={t.onVar} />
          </View>
        </Pressable>
        {onBrowse ? (
          <Pressable
            {...a11yProps({ label: labels.browse })}
            onPress={onBrowse}
            style={(s) => ({
              width: 44,
              height: h,
              borderRadius: rad(t, 14),
              backgroundColor: pstate(s).hovered ? t.primary : t.s3,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            {(s) => <Icon name="folder_open" size={21} color={pstate(s).hovered ? t.onPrimary : t.on} />}
          </Pressable>
        ) : null}
      </View>
      {isOpen ? (
        <OptionSheet t={t}>
          {searchable ? (
            <View
              style={{
                margin: 4,
                marginBottom: 6,
                height: 36,
                borderRadius: rad(t, 12),
                backgroundColor: t.s2,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingHorizontal: 14,
              }}
            >
              <Icon name="search" size={18} color={t.onVar} />
              <TextInput
                autoFocus
                value={q}
                placeholder={labels.search}
                accessibilityLabel={labels.search}
                placeholderTextColor={t.onVar}
                onChangeText={setQ}
                style={{ flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: t.on, ...NO_OUTLINE }}
              />
            </View>
          ) : null}
          <OptionList t={t} options={shown} value={value} onPick={pick} empty={labels.empty} />
        </OptionSheet>
      ) : null}
      {error ? (
        <View style={{ marginTop: 7, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="error" filled size={15} color={t.crit} />
          <Text style={{ ...ui(400), fontSize: 12, color: t.crit }}>{error}</Text>
        </View>
      ) : helper ? (
        <Text style={{ marginTop: 7, ...ui(400), fontSize: 12, color: t.onVar }}>{helper}</Text>
      ) : null}
    </View>
  )
}
