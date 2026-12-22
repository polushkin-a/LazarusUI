// RN twin of web/components/select — Select. A 44px --vsl-s2 pill that opens an --vsl-s1
// options sheet below it (in flow, like the DOM): primary text + check on the selected row, group headers,
// icons, hints, disabled rows, an in-sheet search, an error / note line and an optional Browse square.
import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, mono, pstate, ui, useT } from './base'
import { NO_OUTLINE } from './inputs'
import { boxStyle, type StyleProps } from '../system'

export interface SelectOption {
  value: string
  label: string
  icon?: string
  hint?: string
  group?: string
  disabled?: boolean
}

export function Select({
  value,
  placeholder,
  options,
  onChange,
  disabled,
  error,
  note,
  searchable,
  onBrowse,
  label,
  labels = {},
  t: tp,
  ...box
}: {
  value: string
  placeholder: string
  options: SelectOption[]
  onChange: (v: string) => void
  disabled?: boolean
  error?: string
  note?: string
  searchable?: boolean
  onBrowse?: () => void
  /** Accessible name of the field (else the placeholder). */
  label?: string
  /** Texts (i18n), as on the DOM select. */
  labels?: { search?: string; empty?: string; browse?: string }
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  // A height sizes the field, not the root: the sheet and the error line below it are inside the root too.
  const { height, ...rest } = boxStyle(box)
  const h = typeof height === 'number' ? height : 44
  const root = h === height ? rest : { ...rest, height }
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const current = options.find((o) => o.value === value)
  const shown = searchable && q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options
  const groups = [...new Set(shown.map((o) => o.group).filter(Boolean))] as string[]
  const isOpen = open && !disabled
  const close = () => {
    setOpen(false)
    setQ('')
  }
  const row = (o: SelectOption) => {
    const sel = o.value === value
    return (
      <Pressable
        key={o.value}
        {...a11yProps({ role: 'menuitem', state: { selected: sel } }, o.disabled)}
        disabled={o.disabled}
        onPress={() => {
          onChange(o.value)
          close()
        }}
        style={(s) => ({
          minHeight: 40,
          borderRadius: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 10,
          opacity: o.disabled ? 0.45 : 1,
          backgroundColor: !o.disabled && pstate(s).hovered ? t.s2 : 'transparent',
        })}
      >
        {o.icon ? <Icon name={o.icon} size={18} color={t.onVar} /> : null}
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            minWidth: 0,
            ...ui(sel ? 700 : 500),
            fontSize: 14,
            color: sel ? t.primary : o.disabled ? t.onVar : t.on,
          }}
        >
          {o.label}
        </Text>
        {o.hint ? <Text style={{ ...mono(400), fontSize: 11.5, color: t.onVar }}>{o.hint}</Text> : null}
        {sel ? <Icon name="check" size={19} color={t.primary} /> : null}
      </Pressable>
    )
  }
  return (
    <View style={[{ opacity: disabled ? 0.45 : 1, alignSelf: 'stretch' }, root]}>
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
          accessibilityHint={error ?? note}
          disabled={disabled}
          onPress={() => setOpen((o) => !o)}
          style={(s) => ({
            flex: 1,
            minWidth: 0,
            height: h,
            borderRadius: 14,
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
            style={{ flex: 1, minWidth: 0, ...ui(current ? 600 : 500), fontSize: 14, color: current ? t.on : t.onVar }}
          >
            {current ? current.label : placeholder}
          </Text>
          <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>
            <Icon name="expand_more" size={22} color={t.onVar} />
          </View>
        </Pressable>
        {onBrowse ? (
          <Pressable
            {...a11yProps({ label: labels.browse ?? 'Browse' })}
            onPress={onBrowse}
            style={(s) => ({
              width: 44,
              height: h,
              borderRadius: 14,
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
        <View
          style={{
            marginTop: 6,
            borderRadius: 18,
            backgroundColor: t.s1,
            borderWidth: 1,
            borderColor: t.outline,
            padding: 5,
            gap: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 14 },
            shadowOpacity: 0.28,
            shadowRadius: 18,
            elevation: 10,
          }}
        >
          {searchable ? (
            <View
              style={{
                margin: 2,
                marginBottom: 4,
                height: 36,
                borderRadius: 12,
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
                placeholder={labels.search ?? 'Search…'}
                accessibilityLabel={labels.search ?? 'Search…'}
                placeholderTextColor={t.onVar}
                onChangeText={setQ}
                style={{ flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: t.on, ...NO_OUTLINE }}
              />
            </View>
          ) : null}
          {shown.length === 0 ? (
            <Text
              style={{
                paddingVertical: 14,
                paddingHorizontal: 10,
                textAlign: 'center',
                ...ui(400),
                fontSize: 13,
                color: t.onVar,
              }}
            >
              {labels.empty ?? 'No matches'}
            </Text>
          ) : (
            <>
              {/* Ungrouped options first, then each group under its header (as on the DOM select). */}
              {shown.filter((o) => !o.group).map(row)}
              {groups.map((g) => (
                <View key={g}>
                  <Text
                    style={{
                      ...ui(700),
                      fontSize: 11,
                      letterSpacing: 0.66,
                      textTransform: 'uppercase',
                      color: t.onVar,
                      paddingTop: 8,
                      paddingHorizontal: 10,
                      paddingBottom: 4,
                    }}
                  >
                    {g}
                  </Text>
                  {shown.filter((o) => o.group === g).map(row)}
                </View>
              ))}
            </>
          )}
        </View>
      ) : null}
      {error ? (
        <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="error" size={15} color={t.crit} />
          <Text style={{ ...ui(400), fontSize: 12, color: t.crit }}>{error}</Text>
        </View>
      ) : note ? (
        <Text style={{ marginTop: 6, ...ui(400), fontSize: 12, color: t.onVar }}>{note}</Text>
      ) : null}
    </View>
  )
}
