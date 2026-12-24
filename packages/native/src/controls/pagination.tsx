// RN twin of web/components/pagination — Pagination.
import { Pressable, Text, View } from 'react-native'
import { clamp, pageItems, type Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, isRtl, pstate, ui, useControlled, useT } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface PaginationLabels {
  nav?: string
  previous?: string
  next?: string
  page?: (n: number) => string
}

/** Pagination: the numbers of the pages, with ‹ and › around them. The first and the last page are always there. */
export function Pagination({
  count,
  page: pageProp,
  defaultPage = 0,
  onChange,
  siblings = 1,
  compact,
  disabled,
  labels = {},
  t: tp,
  ...box
}: {
  /** How many pages there are. */
  count: number
  /** The current page, from 0 (controlled). Leave out for an uncontrolled pagination. */
  page?: number
  defaultPage?: number
  /** Fires with the index of the page, from 0. */
  onChange?: (page: number) => void
  /** Pages shown on either side of the current one. Default 1. */
  siblings?: number
  /** "3 / 12" in place of the numbers, for a narrow place. */
  compact?: boolean
  disabled?: boolean
  /** Texts (i18n). `page` names a button by its number, from 1. */
  labels?: PaginationLabels
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [value, setPage] = useControlled(pageProp, defaultPage, onChange)
  const last = Math.max(0, count - 1)
  const page = clamp(value, 0, last)
  const go = (to: number) => {
    if (to !== page) setPage(to)
  }
  const cell = {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  } as const
  const text = { fontSize: 14, fontVariant: ['tabular-nums' as const] }
  const arrow = (d: 1 | -1, label: string) => {
    const off = disabled || (d < 0 ? page === 0 : page === last)
    return (
      <Pressable
        {...a11yProps({ label }, off)}
        disabled={off}
        hitSlop={4}
        onPress={() => go(page + d)}
        style={(s) => ({
          ...cell,
          borderRadius: 12,
          opacity: off ? 0.4 : 1,
          backgroundColor: !off && pstate(s).hovered ? t.s3 : 'transparent',
        })}
      >
        <Icon name={d > 0 !== isRtl() ? 'chevron_right' : 'chevron_left'} size={20} color={t.on} />
      </Pressable>
    )
  }
  return (
    <View
      role="navigation"
      accessibilityLabel={labels.nav ?? 'Pages'}
      {...handleProps(box)}
      style={[{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 2 }, boxStyle(box)]}
    >
      {arrow(-1, labels.previous ?? 'Previous page')}
      {compact ? (
        <Text accessibilityLiveRegion="polite" style={{ ...ui(600), ...text, color: t.on, paddingHorizontal: 8 }}>
          {page + 1} / {last + 1}
        </Text>
      ) : (
        pageItems(page, last + 1, siblings).map((p, i) => {
          if (p === null)
            return (
              <View key={`gap-${i}`} aria-hidden style={cell}>
                <Text style={{ ...ui(400), ...text, color: t.onVar }}>…</Text>
              </View>
            )
          const on = p === page
          return (
            <Pressable
              key={p}
              {...a11yProps({ label: labels.page?.(p + 1) ?? `Page ${p + 1}`, current: on }, disabled)}
              disabled={disabled}
              hitSlop={{ top: 4, bottom: 4 }}
              onPress={() => go(p)}
              style={(s) => ({
                ...cell,
                borderRadius: 12,
                opacity: disabled ? 0.4 : 1,
                backgroundColor: on ? t.pc : !disabled && pstate(s).hovered ? t.s3 : 'transparent',
              })}
            >
              <Text style={{ ...ui(on ? 700 : 600), ...text, color: on ? t.onPc : t.on }}>{p + 1}</Text>
            </Pressable>
          )
        })
      )}
      {arrow(1, labels.next ?? 'Next page')}
    </View>
  )
}
