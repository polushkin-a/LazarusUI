import { Pressable } from 'react-native'
import styled from 'styled-components/native'
import type { Theme } from '@vessel-ui/core'

export interface PageDotsProps {
  t: Theme
  totalPages: number
  page: number
  goToPage: (page: number) => void
  landscape?: boolean
  /** A dot's accessible name (i18n); default "Page 1", "Page 2"… */
  pageLabel?: (i: number) => string
}

// A floating s1 pill (28 thick, 12px ends): under the grid in portrait; in landscape the same
// pill stood up on the right edge — where portrait's bottom edge turns to, so the dots stay put through a rotation.
const DotsContainer = styled.View<{ landscape: boolean; bgColor: string }>`
  flex-direction: ${(p) => (p.landscape ? 'column' : 'row')};
  justify-content: center;
  align-items: center;
  gap: 6px;
  border-radius: 14px;
  background-color: ${(p) => p.bgColor};
  ${(p) => (p.landscape ? 'width: 28px; padding-vertical: 12px;' : 'height: 28px; padding-horizontal: 12px;')}
`

// Active: --vsl-on, long; the rest: --vsl-on-var at half opacity.
const Dot = styled.View<{ width: number; height: number; bgColor: string; dim: boolean }>`
  width: ${(p) => p.width}px;
  height: ${(p) => p.height}px;
  border-radius: 3px;
  background-color: ${(p) => p.bgColor};
  opacity: ${(p) => (p.dim ? 0.5 : 1)};
`

export function PageDots({
  t,
  totalPages,
  page,
  goToPage,
  landscape = false,
  pageLabel = (i) => `Page ${i + 1}`,
}: PageDotsProps) {
  return (
    <DotsContainer landscape={landscape} bgColor={t.s1}>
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
            accessibilityRole="button"
            accessibilityLabel={pageLabel(i)}
            aria-selected={active}
          >
            <Dot
              width={landscape ? 6 : long}
              height={landscape ? long : 6}
              bgColor={active ? t.on : t.onVar}
              dim={!active}
            />
          </Pressable>
        )
      })}
    </DotsContainer>
  )
}
