// The options sheet, shared by Select and Combobox: a --vsl-s1 card in the flow; primary text + check on the selected
// row, group headers, icons, hints, disabled rows. Not part of the public API but for the `SelectOption` type.
import { type ReactNode, useRef } from 'react'
import {
  type LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { ariaState, mono, pstate, ui, rad, px, sized } from './base'

export interface SelectOption {
  value: string
  label: string
  icon?: IconSource
  /** A second, quieter line under the label (a date, a status). */
  sub?: string
  hint?: string
  group?: string
  disabled?: boolean
}

/** The name over a group of rows, in a list of options or a menu. */
export const GroupHead = ({ t, children }: { t: Theme; children: string }) => (
  <Text
    style={sized(t, {
      ...ui(700),
      fontSize: 11,
      letterSpacing: 0.66,
      textTransform: 'uppercase',
      color: t.onVar,
      paddingTop: 8,
      paddingHorizontal: 10,
      paddingBottom: 4,
    })}
  >
    {children}
  </Text>
)

export function OptionSheet({ t, children }: { t: Theme; children: ReactNode }) {
  return (
    <View
      style={sized(t, {
        marginTop: 6,
        borderRadius: rad(t, 18),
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
      })}
    >
      {children}
    </View>
  )
}

const MAX_HEIGHT = 310

/** The rows, ungrouped options first, then each group under its header (as on the DOM select); `empty` without any. A
 * long list scrolls, and opens with the chosen option in sight. */
export function OptionList({
  t,
  options,
  value,
  at = value,
  onPick,
  empty,
}: {
  t: Theme
  options: SelectOption[]
  value: string
  /** The option it opens at. Default: the chosen one. */
  at?: string
  onPick: (o: SelectOption) => void
  empty?: string
}) {
  const list = useRef<ScrollViewInstance>(null)
  const maxHeight = px(t, MAX_HEIGHT)
  // Where the row it opens at and its group are, as they are laid out; `null` once it has been brought into sight.
  const place = useRef<{ row?: { y: number; height: number }; group?: number } | null>({})
  const first = options.find((o) => o.value === at)
  const laidOut = (part: { row?: { y: number; height: number }; group?: number }) => {
    if (!place.current) return
    const { row, group = first?.group ? undefined : 0 } = Object.assign(place.current, part)
    if (!row || group === undefined) return
    place.current = null
    const y = group + row.y
    if (y + row.height > maxHeight) list.current?.scrollTo({ y: y - (maxHeight - row.height) / 2, animated: false })
  }
  const groups = [...new Set(options.map((o) => o.group).filter(Boolean))] as string[]
  const row = (o: SelectOption) => {
    const sel = o.value === value
    return (
      <Pressable
        key={o.value}
        accessible
        role="option"
        {...ariaState({ selected: sel, disabled: !!o.disabled })}
        disabled={o.disabled}
        onPress={() => onPick(o)}
        onLayout={o === first ? (e: LayoutChangeEvent) => laidOut({ row: e.nativeEvent.layout }) : undefined}
        style={(s) =>
          sized(t, {
            minHeight: 40,
            borderRadius: rad(t, 12),
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 10,
            opacity: o.disabled ? 0.45 : 1,
            backgroundColor: !o.disabled && pstate(s).hovered ? t.s2 : 'transparent',
          })
        }
      >
        {o.icon ? <Icon name={o.icon} size={px(t, 18)} color={t.onVar} /> : null}
        <View style={sized(t, { flex: 1, minWidth: 0, gap: 1, paddingVertical: o.sub ? 5 : 0 })}>
          <Text
            numberOfLines={1}
            style={sized(t, {
              ...ui(sel ? 700 : 500),
              fontSize: 14,
              color: sel ? t.primary : o.disabled ? t.onVar : t.on,
            })}
          >
            {o.label}
          </Text>
          {o.sub ? (
            <Text numberOfLines={1} style={sized(t, { ...ui(500), fontSize: 11.5, color: t.onVar })}>
              {o.sub}
            </Text>
          ) : null}
        </View>
        {o.hint ? <Text style={sized(t, { ...mono(500), fontSize: 11.5, color: t.onVar })}>{o.hint}</Text> : null}
        {sel ? <Icon name="check_bold" size={px(t, 19)} color={t.primary} /> : null}
      </Pressable>
    )
  }
  if (!options.length)
    return (
      <Text
        style={sized(t, {
          paddingVertical: 14,
          paddingHorizontal: 10,
          textAlign: 'center',
          ...ui(400),
          fontSize: 13,
          color: t.onVar,
        })}
      >
        {empty}
      </Text>
    )
  return (
    <ScrollView
      ref={list}
      // React Native has no such role; a browser does.
      {...(Platform.OS === 'web' && { role: 'listbox' as never })}
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      style={{ maxHeight }}
      contentContainerStyle={sized(t, { gap: 2 })}
    >
      {options.filter((o) => !o.group).map(row)}
      {groups.map((g) => (
        <View
          key={g}
          role="group"
          aria-label={g}
          onLayout={g === first?.group ? (e) => laidOut({ group: e.nativeEvent.layout.y }) : undefined}
        >
          <GroupHead t={t}>{g}</GroupHead>
          {options.filter((o) => o.group === g).map(row)}
        </View>
      ))}
    </ScrollView>
  )
}
