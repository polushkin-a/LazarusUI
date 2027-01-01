// RN twin of web/components/pagination — Pagination.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import { Pressable, Text, View } from 'react-native'
import type { Theme, LabelsOf } from '@unspoken/vessel-ui-core'
import { clamp, pageItems } from '@unspoken/vessel-ui-core/internal'
import { Icon } from '../icons/Icon'
import { a11yProps, isRtl, pstate, ui, useT, rad, px, sized } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** Pagination: the numbers of the pages, with ‹ and › around them. The first and the last page are always there. */
export function Pagination({
  count,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  siblings = 1,
  compact,
  disabled,
  labels: own,
  t: tp,
  ...box
}: {
  /** How many pages there are. */
  count: number
  /** The current page, from 0 (controlled). Leave out for an uncontrolled pagination. */
  page?: number
  defaultPage?: number
  /** Fires with the index of the page, from 0. */
  onPageChange?: (page: number) => void
  /** Pages shown on either side of the current one. Default 1. */
  siblings?: number
  /** "3 / 12" in place of the numbers, for a narrow place. */
  compact?: boolean
  disabled?: boolean
  /** Its texts. */
  labels?: LabelsOf<'pagination'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('pagination', own)
  const t = useT(tp)
  const [value, setPage] = useControlled(pageProp, defaultPage, onPageChange)
  const last = Math.max(0, count - 1)
  const page = clamp(value, 0, last)
  const go = (to: number) => {
    if (to !== page) setPage(to)
  }
  const cell = {
    minWidth: 36,
    minHeight: 36,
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
        style={(s) =>
          sized(t, {
            ...cell,
            borderRadius: rad(t, 12),
            opacity: off ? 0.4 : 1,
            backgroundColor: !off && pstate(s).hovered ? t.s3 : 'transparent',
          })
        }
      >
        <Icon name={d > 0 !== isRtl() ? 'chevron_right' : 'chevron_left'} size={px(t, 20)} color={t.on} />
      </Pressable>
    )
  }
  return (
    <View
      role="navigation"
      accessibilityLabel={labels.nav}
      {...handleProps(box)}
      style={[sized(t, { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 2 }), boxStyle(box)]}
    >
      {arrow(-1, labels.previous)}
      {compact ? (
        <Text
          accessibilityLiveRegion="polite"
          style={sized(t, { ...ui(600), ...text, color: t.on, paddingHorizontal: 8 })}
        >
          {page + 1} / {last + 1}
        </Text>
      ) : (
        pageItems(page, last + 1, siblings).map((p, i) => {
          if (p === null)
            return (
              <View key={`gap-${i}`} aria-hidden style={sized(t, cell)}>
                <Text style={sized(t, { ...ui(400), ...text, color: t.onVar })}>…</Text>
              </View>
            )
          const on = p === page
          return (
            <Pressable
              key={p}
              {...a11yProps({ label: labels.page(p + 1), current: on }, disabled)}
              disabled={disabled}
              hitSlop={{ top: 4, bottom: 4 }}
              onPress={() => go(p)}
              style={(s) =>
                sized(t, {
                  ...cell,
                  borderRadius: rad(t, 12),
                  opacity: disabled ? 0.4 : 1,
                  backgroundColor: on ? t.pc : !disabled && pstate(s).hovered ? t.s3 : 'transparent',
                })
              }
            >
              <Text style={sized(t, { ...ui(on ? 700 : 600), ...text, color: on ? t.onPc : t.on })}>{p + 1}</Text>
            </Pressable>
          )
        })
      )}
      {arrow(1, labels.next)}
    </View>
  )
}
