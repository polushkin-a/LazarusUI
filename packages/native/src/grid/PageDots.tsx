import { Pressable } from 'react-native'
import styled from 'styled-components/native'
import type { Theme } from '@lazarus-ui/core'

export interface PageDotsProps {
  t: Theme
  totalPages: number
  page: number
  goToPage: (page: number) => void
  landscape?: boolean
}

// Portrait: a floating s2 pill (v2 canon). Landscape: bare dots inside the side rail.
const DotsContainer = styled.View<{ landscape: boolean; bgColor: string }>`
  flex-direction: ${(p) => (p.landscape ? 'column' : 'row')};
  justify-content: center;
  align-items: center;
  gap: 6px;
  ${(p) =>
    p.landscape ? '' : `height: 28px; padding-horizontal: 10px; border-radius: 14px; background-color: ${p.bgColor};`}
`

const Dot = styled.View<{ width: number; height: number; bgColor: string }>`
  width: ${(p) => p.width}px;
  height: ${(p) => p.height}px;
  border-radius: 3px;
  background-color: ${(p) => p.bgColor};
`

export function PageDots({ t, totalPages, page, goToPage, landscape = false }: PageDotsProps) {
  return (
    <DotsContainer landscape={landscape} bgColor={t.s2}>
      {Array.from({ length: totalPages }).map((_, i) => {
        const active = i === page
        // The active dot elongates ALONG the paging axis: wide in portrait (horizontal pager), tall in the
        // landscape side column (vertical pager).
        const long = active ? 20 : 6
        return (
          <Pressable key={i} onPress={() => goToPage(i)} hitSlop={8}>
            <Dot width={landscape ? 6 : long} height={landscape ? long : 6} bgColor={active ? t.on : t.onVar} />
          </Pressable>
        )
      })}
    </DotsContainer>
  )
}
