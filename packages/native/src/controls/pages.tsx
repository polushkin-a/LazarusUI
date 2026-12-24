// RN twin of web/components/pages — PageStrip: a 64 --vsl-s1 pill of 34×52 page
// cards (current = --vsl-pc + 2px --vsl-primary ring, drop target = --vsl-primary) and an "add page" card.
import { Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { mono, Squish, useT } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

export function PageStrip({
  pages,
  page,
  onPage,
  onAdd,
  hot,
  label = (i) => String(i + 1),
  title = (i) => `Page ${i + 1}`,
  addLabel = 'Add page',
  t: tp,
  ...box
}: {
  pages: number
  page: number
  onPage: (i: number) => void
  onAdd?: () => void
  /** The page a dragged tile would land on (lights --vsl-primary). */
  hot?: number | null
  label?: (i: number) => string
  /** A card's accessible name (the tooltip on the DOM). */
  title?: (i: number) => string
  /** The add card's accessible name. */
  addLabel?: string
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <View
      {...handleProps(box)}
      style={[
        {
          height: 64,
          padding: 6,
          borderRadius: 24,
          backgroundColor: t.s1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        boxStyle(box),
      ]}
    >
      {Array.from({ length: pages }, (_, i) => {
        const on = i === page
        const isHot = i === hot
        return (
          <Squish
            key={i}
            scale={0.92}
            a11y={{ label: title(i), current: on }}
            onPress={() => onPage(i)}
            style={() => ({
              width: 34,
              height: 52,
              padding: 5,
              borderRadius: 12,
              backgroundColor: isHot ? t.primary : on ? t.pc : t.s2,
              // outside the card; not an outline, which is the browser's focus ring
              boxShadow: on ? `0 0 0 2px ${t.primary}` : 'none',
              justifyContent: 'flex-end',
              alignItems: 'center',
            })}
          >
            <Text style={{ ...mono(700), fontSize: 11, color: isHot ? t.onPrimary : on ? t.onPc : t.onVar }}>
              {label(i)}
            </Text>
          </Squish>
        )
      })}
      {onAdd ? (
        <Squish
          scale={0.92}
          a11y={{ label: addLabel }}
          onPress={onAdd}
          style={({ hovered }) => ({
            width: 34,
            height: 52,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: t.outline,
            backgroundColor: hovered ? t.s2 : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          {({ hovered }) => <Icon name="add" size={20} color={hovered ? t.on : t.onVar} />}
        </Squish>
      ) : null}
    </View>
  )
}
