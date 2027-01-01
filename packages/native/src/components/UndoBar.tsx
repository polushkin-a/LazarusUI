import { FONT, type LabelsOf, type Theme } from '@unspoken/vessel-ui-core'
import { useLabels } from '@unspoken/vessel-ui-core/react'
import { Pressable, Text, View } from 'react-native'
import { px, rad, sized } from '../controls/base'
import { Icon } from '../icons/Icon'

/** "<Tile> removed · Undo" — the bar that stays 5 s after a tile is removed (--vsl-s3, r24, 48 tall). */
export function UndoBar({
  t,
  label,
  onUndo,
  labels: own,
}: {
  t: Theme
  label: string
  onUndo: () => void
  /** `undo`. */
  labels?: LabelsOf<'grid'>
}) {
  const labels = useLabels('grid', own)
  return (
    <View
      // Said as it comes up, as the web's `role="status"`.
      accessibilityLiveRegion="polite"
      role="status"
      style={sized(t, {
        minHeight: 48,
        borderRadius: rad(t, 24),
        backgroundColor: t.s3,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 14,
        paddingRight: 6,
        paddingVertical: 6,
        maxWidth: '100%',
        alignSelf: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.28,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 10 },
        elevation: 8,
      })}
    >
      <Icon name="delete" size={px(t, 18)} color={t.onVar} />
      <Text
        numberOfLines={3}
        style={sized(t, { flexShrink: 1, fontFamily: FONT.uiSemi, fontSize: 13, fontWeight: '600', color: t.on })}
      >
        {label}
      </Text>
      <Pressable
        onPress={onUndo}
        accessibilityRole="button"
        hitSlop={6}
        style={sized(t, {
          minHeight: 36,
          paddingHorizontal: 12,
          borderRadius: rad(t, 18),
          justifyContent: 'center',
        })}
      >
        <Text style={sized(t, { fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.primary })}>
          {labels.undo}
        </Text>
      </Pressable>
    </View>
  )
}
