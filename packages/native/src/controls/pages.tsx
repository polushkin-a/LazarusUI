// RN twin of web/components/pages — PageStrip: a 64 --vsl-s1 pill of 34×52 page
// cards (current = --vsl-pc + 2px --vsl-primary ring, drop target = --vsl-primary) and an "add page" card.
import { Pressable, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, mono, pstate, Squish, useT } from './base'
import { boxStyle, type StyleProps } from '../system'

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
            a11y={{ label: title(i), state: { selected: on } }}
            onPress={() => onPage(i)}
            style={() => ({
              width: 34,
              height: 52,
              padding: 5,
              borderRadius: 12,
              backgroundColor: isHot ? t.primary : on ? t.pc : t.s2,
              // the ring sits outside the card, like the DOM's box-shadow ring
              outlineWidth: on ? 2 : 0,
              outlineStyle: 'solid',
              outlineColor: t.primary,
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
        <Pressable
          {...a11yProps({ label: addLabel })}
          onPress={onAdd}
          style={(s) => ({
            width: 34,
            height: 52,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: t.outline,
            backgroundColor: pstate(s).hovered ? t.s2 : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          {(s) => <Icon name="add" size={20} color={pstate(s).hovered ? t.on : t.onVar} />}
        </Pressable>
      ) : null}
    </View>
  )
}
