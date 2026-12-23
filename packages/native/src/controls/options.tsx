// The options sheet, shared by Select and Combobox: a --vsl-s1 card in the flow; primary text + check on the selected
// row, group headers, icons, hints, disabled rows. Not part of the public API but for the `SelectOption` type.
import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, mono, pstate, ui } from './base'

export interface SelectOption {
  value: string
  label: string
  icon?: string
  /** A second, quieter line under the label (a date, a status). */
  sub?: string
  hint?: string
  group?: string
  disabled?: boolean
}

export function OptionSheet({ t, children }: { t: Theme; children: ReactNode }) {
  return (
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
      {children}
    </View>
  )
}

/** The rows, ungrouped options first, then each group under its header (as on the DOM select); `empty` without any. */
export function OptionRows({
  t,
  options,
  value,
  onPick,
  empty,
}: {
  t: Theme
  options: SelectOption[]
  value: string
  onPick: (o: SelectOption) => void
  empty: string
}) {
  const groups = [...new Set(options.map((o) => o.group).filter(Boolean))] as string[]
  const row = (o: SelectOption) => {
    const sel = o.value === value
    return (
      <Pressable
        key={o.value}
        {...a11yProps({ role: 'menuitem', state: { selected: sel } }, o.disabled)}
        disabled={o.disabled}
        onPress={() => onPick(o)}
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
        <View style={{ flex: 1, minWidth: 0, gap: 1, paddingVertical: o.sub ? 5 : 0 }}>
          <Text
            numberOfLines={1}
            style={{
              ...ui(sel ? 700 : 500),
              fontSize: 14,
              color: sel ? t.primary : o.disabled ? t.onVar : t.on,
            }}
          >
            {o.label}
          </Text>
          {o.sub ? (
            <Text numberOfLines={1} style={{ ...ui(500), fontSize: 11.5, color: t.onVar }}>
              {o.sub}
            </Text>
          ) : null}
        </View>
        {o.hint ? <Text style={{ ...mono(500), fontSize: 11.5, color: t.onVar }}>{o.hint}</Text> : null}
        {sel ? <Icon name="check_bold" size={19} color={t.primary} /> : null}
      </Pressable>
    )
  }
  if (!options.length)
    return (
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
        {empty}
      </Text>
    )
  return (
    <>
      {options.filter((o) => !o.group).map(row)}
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
          {options.filter((o) => o.group === g).map(row)}
        </View>
      ))}
    </>
  )
}
