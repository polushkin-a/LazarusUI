// RN twin of web/components/menu.
import { useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import type { LabelsOf, Theme } from '@unspoken/vessel-ui-core'
import { menuRuns } from '@unspoken/vessel-ui-core/internal'
import { useLabels } from '@unspoken/vessel-ui-core/react'
import { Icon } from '../icons/Icon'
import { type A11y, a11yProps, isRtl, mono, pstate, px, rad, sized, ui, useT } from './base'
import type { MenuEntry, MenuItem, MenuSubmenu } from './menuitems'
import { GroupHead } from './options'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface MenuProps extends StyleProps {
  items: MenuEntry[]
  /** Called when an item is picked, before its `onClick`: what that opens finds the menu gone. */
  onClose?: () => void
  /** The menu's name for a screen reader. */
  'aria-label'?: string
  /** This menu's words, over those of the `VesselProvider`. */
  labels?: LabelsOf<'menu'>
  t?: Theme
}

/** The submenu that `path` leads to; the way ends early where the items have changed under it. */
function follow(items: MenuEntry[], path: number[]): MenuSubmenu[] {
  const way: MenuSubmenu[] = []
  for (const i of path) {
    const it = (way.at(-1)?.items ?? items)[i] as MenuItem | undefined
    if (!it?.items || it.disabled) break
    way.push(it)
  }
  return way
}

/** Menu: a floating --vsl-s1 card of items — icon + label + shortcut, danger rows, ticks, headings, dividers. A submenu
 * takes the place of the menu, with a way back over it: a phone has no room for two side by side. */
export function Menu({ items, onClose, 'aria-label': label, labels: own, t: tp, ...box }: MenuProps) {
  const t = useT(tp)
  const labels = useLabels('menu', own)
  const [path, setPath] = useState<number[]>([])
  const way = follow(items, path)
  const sub = way.at(-1)
  const pick = (it: MenuItem, i: number) => {
    if (it.items) return setPath([...path.slice(0, way.length), i])
    const on = it.checked !== undefined
    if (!(on && it.keepOpen)) {
      setPath([])
      onClose?.()
    }
    if (!on) it.onClick?.()
    else if (!(it.radio && it.checked)) it.onChange?.(!it.checked)
  }
  const row = (it: MenuEntry, i: number) =>
    it.divider || it.heading !== undefined ? (
      <View
        key={i}
        style={sized(t, { borderTopWidth: 1, marginVertical: 4, marginHorizontal: 6, borderColor: t.outline })}
      />
    ) : (
      // Its own place in the path, so that a row held down doesn't turn into one of the submenu.
      <ItemRow key={`${way.length}-${i}`} t={t} item={it} onPress={() => pick(it, i)} />
    )
  return (
    <View
      accessibilityRole="menu"
      aria-label={label}
      {...handleProps(box)}
      style={[
        sized(t, {
          minWidth: 240,
          alignSelf: 'flex-start',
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
        }),
        boxStyle(box),
      ]}
    >
      {sub ? (
        <ItemRow
          key="back"
          t={t}
          item={{ icon: isRtl() ? 'chevron_right' : 'chevron_left', label: sub.label }}
          name={`${labels.back}, ${sub.label}`}
          onPress={() => setPath(path.slice(0, way.length - 1))}
        />
      ) : null}
      {menuRuns(sub?.items ?? items).map(({ heading: h, rows }, n) =>
        h ? (
          <View key={`g${n}`} role="group" aria-label={h.heading} style={sized(t, { gap: 2 })}>
            <GroupHead t={t}>{h.heading as string}</GroupHead>
            {rows.map(([it, i]) => row(it, i))}
          </View>
        ) : (
          rows.map(([it, i]) => row(it, i))
        ),
      )}
    </View>
  )
}

function ItemRow({ t, item: it, name, onPress }: { t: Theme; item: MenuItem; name?: string; onPress: () => void }) {
  const check = it.checked !== undefined && it
  const danger = !check && !it.items && it.danger
  const color = danger ? t.crit : t.on
  // A phone knows no menu item with a tick: there it is the box or the radio button that it looks like.
  const kind = check && (check.radio ? 'radio' : 'checkbox')
  const role = (kind ? (Platform.OS === 'web' ? `menuitem${kind}` : kind) : 'menuitem') as A11y['role']
  return (
    <Pressable
      {...a11yProps(
        {
          role,
          label: name,
          state: check ? { checked: check.checked } : it.items ? { expanded: false } : {},
        },
        it.disabled,
      )}
      {...(it.items && { 'aria-haspopup': 'menu' as const })}
      disabled={it.disabled}
      onPress={onPress}
      style={(s) =>
        sized(t, {
          opacity: it.disabled ? 0.45 : 1,
          minHeight: 40,
          borderRadius: rad(t, 12),
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 10,
          backgroundColor: pstate(s).hovered ? (danger ? t.critC : t.s2) : 'transparent',
        })
      }
    >
      {it.icon ? <Icon name={it.icon} size={px(t, 19)} color={color} /> : null}
      <Text style={sized(t, { flex: 1, ...ui(danger || name ? 600 : 500), fontSize: 14, color })}>{it.label}</Text>
      {!it.items && it.shortcut ? (
        <Text style={sized(t, { ...mono(danger ? 600 : 500), fontSize: 11.5, color: t.onVar })}>{it.shortcut}</Text>
      ) : null}
      {check ? (
        <View style={sized(t, { width: 19, height: 19 })}>
          {check.checked ? <Icon name="check_bold" size={px(t, 19)} color={t.primary} /> : null}
        </View>
      ) : null}
      {it.items ? <Icon name={isRtl() ? 'chevron_left' : 'chevron_right'} size={px(t, 19)} color={t.onVar} /> : null}
    </Pressable>
  )
}
