// RN twin of web/components/pages — PageStrip: a 64 --vsl-s1 pill of 34×52 page
// cards (current = --vsl-pc + 2px --vsl-primary ring, drop target = --vsl-primary) and an "add page" card.
import { useLabels } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import { Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { mono, Squish, useT, rad, px, sized } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

export function PageStrip({
  count,
  page,
  onPageChange,
  onAdd,
  hot,
  labels: own,
  t: tp,
  ...box
}: {
  /** How many pages there are. */
  count: number
  /** The current page, from 0. */
  page: number
  onPageChange: (page: number) => void
  onAdd?: () => void
  /** The page a dragged tile would land on (lights --vsl-primary). */
  hot?: number | null
  /** `page` names a card, `number` stands on it; both get the page's number, from 1. `add` names the add card. */
  labels?: LabelsOf<'pageStrip'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('pageStrip', own)
  const t = useT(tp)
  return (
    <View
      {...handleProps(box)}
      style={[
        sized(t, {
          minHeight: 64,
          padding: 6,
          borderRadius: rad(t, 24),
          backgroundColor: t.s1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }),
        boxStyle(box),
      ]}
    >
      {Array.from({ length: count }, (_, i) => {
        const on = i === page
        const isHot = i === hot
        return (
          <Squish
            key={i}
            scale={0.92}
            a11y={{ label: labels.page(i + 1), current: on }}
            onPress={() => onPageChange(i)}
            style={() =>
              sized(t, {
                width: 34,
                minHeight: 52,
                padding: 5,
                borderRadius: rad(t, 12),
                backgroundColor: isHot ? t.primary : on ? t.pc : t.s2,
                // outside the card; not an outline, which is the browser's focus ring
                boxShadow: on ? `0 0 0 2px ${t.primary}` : 'none',
                justifyContent: 'flex-end',
                alignItems: 'center',
              })
            }
          >
            <Text style={sized(t, { ...mono(700), fontSize: 11, color: isHot ? t.onPrimary : on ? t.onPc : t.onVar })}>
              {labels.number(i + 1)}
            </Text>
          </Squish>
        )
      })}
      {onAdd ? (
        <Squish
          scale={0.92}
          a11y={{ label: labels.add }}
          onPress={onAdd}
          style={({ hovered }) =>
            sized(t, {
              width: 34,
              minHeight: 52,
              borderRadius: rad(t, 12),
              borderWidth: 1.5,
              borderColor: t.outline,
              backgroundColor: hovered ? t.s2 : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            })
          }
        >
          {({ hovered }) => <Icon name="add" size={px(t, 20)} color={hovered ? t.on : t.onVar} />}
        </Squish>
      ) : null}
    </View>
  )
}
