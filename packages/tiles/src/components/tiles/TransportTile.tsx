import { Platform, type ViewStyle } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import type { Theme } from '@lazarus-ui/native'
import { Tile } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'

export interface TransportTileProps {
  t: Theme
  box: WidgetBox
  /** skip_previous / play_arrow / pause / skip_next. */
  icon: string
  /** The play button: a --primary fill with an --on-primary glyph (else the --s1 surface). */
  accent?: boolean
  /** A full circle (canon: paused play button) instead of the tile's rounded square. */
  round?: boolean
  onPress?: () => void
}

/**
 * A media transport button placed as its own tile (canon "Spotify": Previous / Play-Pause / Next, 1×1). The play
 * button is filled --primary and morphs between a rounded square while playing and a circle while paused.
 */
export function TransportTile({ t, box, icon, accent, round, onPress }: TransportTileProps) {
  const side = Math.min(box.width, box.height)
  const shape: ViewStyle = {
    // canon at 74px: paused play = a circle (37), playing = 22, prev / next keep the tile's own 24
    ...(round ? { borderRadius: side / 2 } : accent ? { borderRadius: 22 } : null),
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ transition: 'border-radius 360ms var(--sp-fast, ease)' } as ViewStyle) : null),
  }
  return (
    <Tile t={t} tint={accent ? t.primary : undefined} onPress={onPress} style={[box, shape]}>
      <Icon name={icon} size={Math.round(side * (accent ? 0.51 : 0.46))} color={accent ? t.onPrimary : t.on} />
    </Tile>
  )
}
