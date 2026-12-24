import { Pressable, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { a11yProps } from '../controls/base'

export interface PageDotsProps {
  t: Theme
  totalPages: number
  page: number
  goToPage: (page: number) => void
  landscape?: boolean
  /** A dot's accessible name (i18n); default "Page 1", "Page 2"… */
  pageLabel?: (i: number) => string
}

export function PageDots({
  t,
  totalPages,
  page,
  goToPage,
  landscape = false,
  pageLabel = (i) => `Page ${i + 1}`,
}: PageDotsProps) {
  return (
    // A floating s1 pill (28 thick, 12px ends): under the grid in portrait; in landscape the same pill stood up on the
    // right edge — where portrait's bottom edge turns to, so the dots stay put through a rotation.
    <View
      style={{
        flexDirection: landscape ? 'column' : 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
        borderRadius: 14,
        backgroundColor: t.s1,
        ...(landscape ? { width: 28, paddingVertical: 12 } : { height: 28, paddingHorizontal: 12 }),
      }}
    >
      {Array.from({ length: totalPages }).map((_, i) => {
        const active = i === page
        // The active dot elongates ALONG the paging axis: wide in portrait (horizontal pager), tall in the
        // landscape side column (vertical pager).
        const long = active ? 20 : 6
        return (
          <Pressable
            key={i}
            onPress={() => goToPage(i)}
            // reaches past the pill's edge across the axis; along it, to halfway between two dots
            hitSlop={
              landscape ? { left: 19, right: 19, top: 3, bottom: 3 } : { top: 19, bottom: 19, left: 3, right: 3 }
            }
            {...a11yProps({ label: pageLabel(i), current: active })}
          >
            <View
              style={{
                width: landscape ? 6 : long,
                height: landscape ? long : 6,
                borderRadius: 3,
                backgroundColor: active ? t.on : t.onVar,
                opacity: active ? 1 : 0.5,
              }}
            />
          </Pressable>
        )
      })}
    </View>
  )
}
