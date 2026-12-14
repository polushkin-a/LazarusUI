import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { useTileText } from '../text'
import { withAlpha } from './voiceGridParts'

/**
 * A disabled tile (canon "Disabled" / "Plugin disabled"): its last face stays, veiled at 88% --s1, with an
 * extension_off note — "Telemetry off", "Discord disabled"… A 1×1 just reads "Off". Wrap any tile.
 */
export function OffVeil({ t, box, label, children }: { t: Theme; box: WidgetBox; label: string; children: ReactNode }) {
  const tx = useTileText()
  return (
    <View style={[box, { borderRadius: 24, overflow: 'hidden' }]}>
      {children}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: withAlpha(t.s1, 0.88),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingHorizontal: 6,
        }}
      >
        <Icon name="extension_off" size={18} color={t.onVar} />
        <Text
          numberOfLines={2}
          style={{ fontFamily: FONT.uiBold, fontSize: 11.5, fontWeight: '700', color: t.onVar, textAlign: 'center' }}
        >
          {box.width < 100 ? tx.off : label}
        </Text>
      </View>
    </View>
  )
}
