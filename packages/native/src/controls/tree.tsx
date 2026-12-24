// RN twin of web/components/tree — TreeSelect. Sections → groups →
// items with tri-state checkboxes that roll up; counts show ticked/total; rows flagged `warn` carry a
// warning. Rows with a `group` nest under an expandable group row. The ticked item paths are the value (`value` /
// `defaultValue` / `onChange`), as on the web.
import { useState } from 'react'
import { type AccessibilityActionEvent, Pressable, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, mono, pstate, ui, useControlled, useT } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface TreeRow {
  path: string
  name: string
  value?: string
  /** Value tone: --vsl-crit when over its limit. */
  crit?: boolean
  warn?: boolean
  /** Group (Reports / Notes / …) — rows with one nest under a group row. */
  group?: string
}
export interface TreeSection {
  id: string
  name: string
  icon: string
  total: number
  rows: TreeRow[]
  disabled?: boolean
}

function Box({ t, on, mixed }: { t: Theme; on: boolean; mixed?: boolean }) {
  const fill = on || !!mixed
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: fill ? t.primary : 'transparent',
        borderWidth: fill ? 0 : 2,
        borderColor: t.onVar,
      }}
    >
      {fill ? <Icon name={mixed ? 'remove_bold' : 'check_bold'} size={17} color={t.onPrimary} /> : null}
    </View>
  )
}

/** Texts (i18n). */
export interface TreeSelectLabels {
  /** Under a `warn` row. Default `Needs attention`. */
  warn?: string
  /** The screen-reader action that ticks a whole section / group. Default `Select all`. */
  selectAll?: string
  /** A header's ticked count, read after its name. Default `2 of 5`. */
  count?: (ticked: number, total: number) => string
}

const EMPTY: string[] = []

export function TreeSelect({
  sections,
  value,
  defaultValue = EMPTY,
  onChange,
  defaultExpanded,
  labels = {},
  t: tp,
  ...box
}: {
  sections: TreeSection[]
  /** Ticked item paths (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled tree. */
  value?: string[]
  defaultValue?: string[]
  /** Fires with every ticked path after a change. */
  onChange?: (paths: string[]) => void
  /** Rows open at first: section ids and `section/group` keys. Default: the first section. */
  defaultExpanded?: string[]
  labels?: TreeSelectLabels
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const L = {
    warn: labels.warn ?? 'Needs attention',
    selectAll: labels.selectAll ?? 'Select all',
    count: labels.count ?? ((n: number, of: number) => `${n} of ${of}`),
  }
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      (
        defaultExpanded ??
        sections
          .slice(0, 1)
          .filter((s) => !s.disabled)
          .map((s) => s.id)
      ).map((k) => [k, true]),
    ),
  )
  const [checked, setChecked] = useControlled(value, defaultValue, onChange)
  const on = new Set(checked)
  const flip = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }))
  const count = (rows: TreeRow[]) => rows.filter((r) => on.has(r.path)).length
  // Ticks every row, or clears them when all are ticked already.
  const setAll = (rows: TreeRow[]) => {
    const all = count(rows) === rows.length
    const next = new Set(on)
    for (const r of rows) {
      if (all) next.delete(r.path)
      else next.add(r.path)
    }
    setChecked([...next])
  }
  const rowStyle = (pl: number, off?: boolean) => (s: Parameters<typeof pstate>[0]) => ({
    height: 40,
    borderRadius: 12,
    paddingLeft: pl,
    paddingRight: 10,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    opacity: off ? 0.45 : 1,
    backgroundColor: pstate(s).hovered ? t.s3 : 'transparent',
  })
  const chevron = (k: string) => (
    <View style={{ width: 20, alignItems: 'center', transform: [{ rotate: open[k] ? '0deg' : '-90deg' }] }}>
      <Icon name="expand_more" size={20} color={t.onVar} />
    </View>
  )
  // A header reads as one expandable button; its tri-state box is reached as a custom action ("Select all").
  const header = (k: string, name: string, rows: TreeRow[], disabled?: boolean) => {
    const n = count(rows)
    return {
      ...a11yProps(
        {
          label: `${name}, ${L.count(n, rows.length)}`,
          state: {
            expanded: !!open[k] && !disabled,
            checked: n === rows.length && n > 0 ? true : n > 0 ? 'mixed' : false,
          },
        },
        disabled,
      ),
      // A disabled section takes no screen-reader actions either (`disabled` only stops the press).
      accessibilityActions: disabled ? [] : [{ name: 'activate' }, { name: 'selectAll', label: L.selectAll }],
      onAccessibilityAction: (e: AccessibilityActionEvent) => {
        if (disabled) return
        if (e.nativeEvent.actionName === 'selectAll') setAll(rows)
        else flip(k)
      },
    }
  }
  const triBox = (rows: TreeRow[], disabled?: boolean) => {
    const n = count(rows)
    return (
      <Pressable onPress={() => setAll(rows)} disabled={disabled} hitSlop={6}>
        <Box t={t} on={n === rows.length && n > 0} mixed={n > 0 && n < rows.length} />
      </Pressable>
    )
  }
  const title = (label: string) => (
    <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, ...ui(700), fontSize: 14, color: t.on }}>
      {label}
    </Text>
  )
  const countText = (n: number, of: number) => (
    <Text style={{ ...mono(400), fontSize: 12, color: t.onVar }}>
      {n}/{of}
    </Text>
  )
  const leaf = (r: TreeRow, pl: number) => {
    const ron = on.has(r.path)
    return (
      <Pressable
        key={r.path}
        {...a11yProps({ role: 'checkbox', label: r.name, state: { checked: ron } })}
        accessibilityHint={r.warn ? L.warn : r.path}
        onPress={() => setAll([r])}
        style={rowStyle(pl)}
      >
        <View style={{ width: 20 }} />
        <Box t={t} on={ron} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text numberOfLines={1} style={{ ...ui(500), fontSize: 14, color: ron ? t.on : t.onVar, flexShrink: 1 }}>
              {r.name}
            </Text>
            {r.warn ? <Icon name="warning" filled size={15} color={t.warn} /> : null}
          </View>
          <Text numberOfLines={1} style={{ ...mono(400), fontSize: 11, color: t.onVar }}>
            {r.warn ? L.warn : r.path}
          </Text>
        </View>
        {r.value ? <Text style={{ ...mono(700), fontSize: 13, color: r.crit ? t.crit : t.on }}>{r.value}</Text> : null}
      </Pressable>
    )
  }
  return (
    <View
      {...handleProps(box)}
      style={[{ borderRadius: 22, backgroundColor: t.s2, padding: 6, gap: 1, alignSelf: 'stretch' }, boxStyle(box)]}
    >
      {sections.map((s) => {
        const groups = [...new Set(s.rows.map((r) => r.group).filter(Boolean))] as string[]
        const loose = s.rows.filter((r) => !r.group)
        return (
          <View key={s.id} style={{ gap: 1 }}>
            <Pressable
              {...header(s.id, s.name, s.rows, s.disabled)}
              disabled={s.disabled}
              onPress={() => flip(s.id)}
              style={rowStyle(10, s.disabled)}
            >
              {chevron(s.id)}
              {triBox(s.rows, s.disabled)}
              <Icon name={s.icon} size={19} color={t.onVar} />
              {title(s.name)}
              {countText(count(s.rows), s.total)}
            </Pressable>
            {open[s.id] && !s.disabled
              ? groups.map((g) => {
                  const rows = s.rows.filter((r) => r.group === g)
                  const key = `${s.id}/${g}`
                  return (
                    <View key={key} style={{ gap: 1 }}>
                      <Pressable {...header(key, g, rows)} onPress={() => flip(key)} style={rowStyle(36)}>
                        {chevron(key)}
                        {triBox(rows)}
                        {title(g)}
                        {countText(count(rows), rows.length)}
                      </Pressable>
                      {open[key] ? rows.map((r) => leaf(r, 62)) : null}
                    </View>
                  )
                })
              : null}
            {open[s.id] && !s.disabled ? loose.map((r) => leaf(r, 36)) : null}
          </View>
        )
      })}
    </View>
  )
}
