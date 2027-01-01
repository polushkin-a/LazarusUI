import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { Pressable, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { a11yProps, rad, sized } from '../controls/base'

export interface PageDotsProps {
  t: Theme
  /** How many pages there are. */
  count: number
  /** The current page, from 0 (controlled). Leave out for dots that keep it themselves. */
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  landscape?: boolean
  /** `page` names a dot by its number, from 1. */
  labels?: LabelsOf<'grid'>
}

export function PageDots({
  t,
  count,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  landscape = false,
  labels: own,
}: PageDotsProps) {
  const labels = useLabels('grid', own)
  const [at, setPage] = useControlled(pageProp, defaultPage, onPageChange)
  const current = Math.min(at, count - 1) // the last pages may be taken away
  return (
    // A floating s1 pill (28 thick, 12px ends): under the grid in portrait; in landscape the same pill stood up on the
    // right edge — where portrait's bottom edge turns to, so the dots stay put through a rotation.
    <View
      style={sized(t, {
        flexDirection: landscape ? 'column' : 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
        borderRadius: rad(t, 14),
        backgroundColor: t.s1,
        ...(landscape ? { width: 28, paddingVertical: 12 } : { height: 28, paddingHorizontal: 12 }),
      })}
    >
      {Array.from({ length: count }).map((_, i) => {
        const active = i === current
        // The active dot elongates ALONG the paging axis: wide in portrait (horizontal pager), tall in the
        // landscape side column (vertical pager).
        const long = active ? 20 : 6
        return (
          <Pressable
            key={i}
            onPress={() => !active && setPage(i)}
            // reaches past the pill's edge across the axis; along it, to halfway between two dots
            hitSlop={
              landscape ? { left: 19, right: 19, top: 3, bottom: 3 } : { top: 19, bottom: 19, left: 3, right: 3 }
            }
            {...a11yProps({ label: labels.page(i + 1), current: active })}
          >
            <View
              style={sized(t, {
                width: landscape ? 6 : long,
                height: landscape ? long : 6,
                borderRadius: 3,
                backgroundColor: active ? t.on : t.onVar,
                opacity: active ? 1 : 0.5,
              })}
            />
          </Pressable>
        )
      })}
    </View>
  )
}
