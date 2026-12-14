import { View } from 'react-native'
import type { Theme } from '@lazarus-ui/native'
import { Tile } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { CtrlBtn } from './nowPlayingParts'

export interface TransportRowProps {
  t: Theme
  box: WidgetBox
  playing: boolean
  /** The player can't go back / forward right now (a live stream): that button dims and does nothing. */
  canPrev?: boolean
  canNext?: boolean
  onPrev?: () => void
  onPlay?: () => void
  onNext?: () => void
}

/**
 * Previous · Play/Pause · Next in one tile (3×1 / 4×1) — the Now Playing compact tile's controls on their own, for a
 * player you only drive. The play button morphs like the others: a circle while paused, a rounded square playing.
 */
export function TransportRow({
  t,
  box,
  playing,
  canPrev = true,
  canNext = true,
  onPrev,
  onPlay,
  onNext,
}: TransportRowProps) {
  const big = Math.max(40, Math.min(64, Math.round(box.height * 0.62)))
  const side = Math.round(big * 0.8)
  return (
    <Tile t={t} style={box}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
        <View style={{ opacity: canPrev ? 1 : 0.35 }}>
          <CtrlBtn
            icon="skip_previous"
            size={Math.round(side * 0.62)}
            diameter={side}
            radius={side / 2}
            bg="transparent"
            color={t.on}
            onPress={canPrev ? onPrev : undefined}
          />
        </View>
        <CtrlBtn
          icon={playing ? 'pause' : 'play_arrow'}
          size={Math.round(big * 0.55)}
          diameter={big}
          radius={playing ? Math.round(big * 0.28) : big / 2}
          bg={t.primary}
          color={t.onPrimary}
          onPress={onPlay}
        />
        <View style={{ opacity: canNext ? 1 : 0.35 }}>
          <CtrlBtn
            icon="skip_next"
            size={Math.round(side * 0.62)}
            diameter={side}
            radius={side / 2}
            bg="transparent"
            color={t.on}
            onPress={canNext ? onNext : undefined}
          />
        </View>
      </View>
    </Tile>
  )
}
