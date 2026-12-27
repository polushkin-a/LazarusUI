// RN twin of web/components/tree — TreeSelect. Sections → groups →
// items with tri-state checkboxes that roll up; counts show ticked/total; rows flagged `warn` carry a
// warning. Rows with a `group` nest under an expandable group row. The ticked item paths are the value (`value` /
// `defaultValue` / `onChange`), as on the web.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import { useState } from 'react'
import { type AccessibilityActionEvent, Pressable, Text, View } from 'react-native'
import type { Theme, LabelsOf } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, ariaState, isRtl, mono, pstate, ui, useT, rad, px, sized } from './base'
import { CheckBox } from './check'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import type { StyleProps } from '../system'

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
  icon: IconSource
  /** How many items the section has, when `rows` holds only some of them: its box is then never all ticked. Default: the `rows`. */
  total?: number
  rows: TreeRow[]
  disabled?: boolean
}

const EMPTY: string[] = []

export function TreeSelect({
  sections,
  value,
  defaultValue = EMPTY,
  onChange,
  defaultExpanded,
  labels: own,
  disabled: off,
  t: tp,
  ...frame
}: {
  sections: TreeSection[]
  /** Ticked item paths (controlled). Leave out, optionally with `defaultValue`, for an uncontrolled tree. */
  value?: string[]
  defaultValue?: string[]
  /** Fires with every ticked path after a change. */
  onChange?: (paths: string[]) => void
  /** Rows open at first: section ids and `section/group` keys. Default: the first section. */
  defaultExpanded?: string[]
  labels?: LabelsOf<'treeSelect'>
  /** The rows still open and close, but can't be ticked. */
  disabled?: boolean
  t?: Theme
} & ControlFrameProps &
  StyleProps) {
  const labels = useLabels('treeSelect', own)
  const t = useT(tp)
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
    if (off || !rows.length) return
    const all = count(rows) === rows.length
    const next = new Set(on)
    for (const r of rows) {
      if (all) next.delete(r.path)
      else next.add(r.path)
    }
    setChecked([...next])
  }
  const rowStyle = (pl: number, dim?: boolean) => (s: Parameters<typeof pstate>[0]) =>
    sized(t, {
      minHeight: 40,
      borderRadius: rad(t, 12),
      paddingLeft: pl,
      paddingRight: 10,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 10,
      opacity: dim ? 0.45 : 1,
      backgroundColor: pstate(s).hovered ? t.s3 : 'transparent',
    })
  const chevron = (k: string) => (
    <View
      style={sized(t, {
        width: 20,
        alignItems: 'center',
        transform: [{ rotate: open[k] ? '0deg' : isRtl() ? '90deg' : '-90deg' }],
      })}
    >
      <Icon name="expand_more" size={px(t, 20)} color={t.onVar} />
    </View>
  )
  // A header reads as one expandable button; its tri-state box is reached as a custom action ("Select all").
  // A section that holds only some of its items (`of`) is never all ticked.
  const ticked = (rows: TreeRow[], of = rows.length): boolean | 'mixed' => {
    const n = count(rows)
    return n > 0 && n === rows.length && of <= n ? true : n > 0 ? 'mixed' : false
  }
  const header = (k: string, name: string, rows: TreeRow[], of = rows.length, disabled?: boolean) => {
    const n = count(rows)
    return {
      ...a11yProps(
        {
          label: `${name}, ${labels.count(n, of)}`,
          state: {
            expanded: !!open[k] && !disabled,
            checked: ticked(rows, of),
          },
        },
        disabled,
      ),
      // A disabled section takes no screen-reader actions either (`disabled` only stops the press).
      accessibilityActions: disabled
        ? []
        : [{ name: 'activate' }, ...(off ? [] : [{ name: 'selectAll', label: labels.selectAll }])],
      onAccessibilityAction: (e: AccessibilityActionEvent) => {
        if (disabled) return
        if (e.nativeEvent.actionName === 'selectAll') setAll(rows)
        else flip(k)
      },
    }
  }
  const triBox = (rows: TreeRow[], of?: number, disabled?: boolean) => {
    const state = ticked(rows, of)
    return (
      <Pressable onPress={() => setAll(rows)} disabled={disabled || off} hitSlop={6}>
        <CheckBox t={t} on={state === true} mixed={state === 'mixed'} />
      </Pressable>
    )
  }
  const title = (label: string) => (
    <Text numberOfLines={1} style={sized(t, { flex: 1, minWidth: 0, ...ui(700), fontSize: 14, color: t.on })}>
      {label}
    </Text>
  )
  const countText = (n: number, of: number) => (
    <Text style={sized(t, { ...mono(400), fontSize: 12, color: t.onVar })}>
      {n}/{of}
    </Text>
  )
  const leaf = (r: TreeRow, pl: number) => {
    const ron = on.has(r.path)
    return (
      <Pressable
        key={r.path}
        {...a11yProps({ role: 'checkbox', label: r.name, state: { checked: ron } }, off)}
        disabled={off}
        accessibilityHint={r.warn ? labels.warn : r.path}
        onPress={() => setAll([r])}
        style={rowStyle(pl)}
      >
        <View style={sized(t, { width: 20 })} />
        <CheckBox t={t} on={ron} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 4 })}>
            <Text
              numberOfLines={1}
              style={sized(t, { ...ui(500), fontSize: 14, color: ron ? t.on : t.onVar, flexShrink: 1 })}
            >
              {r.name}
            </Text>
            {r.warn ? <Icon name="warning" filled size={px(t, 15)} color={t.warn} /> : null}
          </View>
          <Text numberOfLines={1} style={sized(t, { ...mono(400), fontSize: 11, color: t.onVar })}>
            {r.warn ? labels.warn : r.path}
          </Text>
        </View>
        {r.value ? (
          <Text style={sized(t, { ...mono(700), fontSize: 13, color: r.crit ? t.crit : t.on })}>{r.value}</Text>
        ) : null}
      </Pressable>
    )
  }
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle, style, a11y }) => (
        <View
          role="group"
          {...ariaState({ disabled: !!off })}
          {...a11y}
          {...handle}
          style={[
            sized(t, {
              borderRadius: rad(t, 22),
              backgroundColor: t.s2,
              padding: 6,
              gap: 1,
              alignSelf: 'stretch',
              opacity: off ? 0.45 : 1,
            }),
            style,
          ]}
        >
          {sections.map((s) => {
            const groups = [...new Set(s.rows.map((r) => r.group).filter(Boolean))] as string[]
            const loose = s.rows.filter((r) => !r.group)
            return (
              <View key={s.id} style={sized(t, { gap: 1 })}>
                <Pressable
                  {...header(s.id, s.name, s.rows, s.total, s.disabled)}
                  disabled={s.disabled}
                  onPress={() => flip(s.id)}
                  style={rowStyle(10, s.disabled)}
                >
                  {chevron(s.id)}
                  {triBox(s.rows, s.total, s.disabled)}
                  <Icon name={s.icon} size={px(t, 19)} color={t.onVar} />
                  {title(s.name)}
                  {countText(count(s.rows), s.total ?? s.rows.length)}
                </Pressable>
                {open[s.id] && !s.disabled
                  ? groups.map((g) => {
                      const rows = s.rows.filter((r) => r.group === g)
                      const key = `${s.id}/${g}`
                      return (
                        <View key={key} style={sized(t, { gap: 1 })}>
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
      )}
    </ControlFrame>
  )
}
