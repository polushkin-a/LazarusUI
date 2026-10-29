import { Image, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { Icon } from '../../icons/Icon'
import type { Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { Art } from './nowPlayingParts'

const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const

/**
 * Now Playing at 1×1: the album art fills the tile. Playing — a circular progress ring over the undimmed art;
 * paused — the art dims under a pause glyph. Tapping the tile plays / pauses (the grid routes the tap to the plugin).
 */
export function NowPlayingCover({
  t,
  box,
  art,
  pos,
  len,
  playing,
}: {
  t: Theme
  box: WidgetBox
  art?: string
  pos: number
  len: number
  playing: boolean
}) {
  const side = Math.min(box.width, box.height)
  const stroke = Math.max(3, Math.round(side * 0.055))
  const r = side / 2 - stroke / 2 - Math.round(side * 0.1)
  const c = 2 * Math.PI * r
  const frac = len > 0 ? Math.max(0, Math.min(1, pos / len)) : 0
  return (
    <Tile t={t} style={box}>
      <View style={FILL}>
        {art ? (
          <Image source={{ uri: art }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
        ) : (
          <Art t={t} size={side} radius={0} />
        )}
      </View>
      <View
        style={[
          FILL,
          // Playing leaves the art as it is; only the pause state dims it.
          {
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: playing ? 'transparent' : 'rgba(0,0,0,0.45)',
          },
        ]}
      >
        {playing ? (
          <Svg width={side} height={side} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle
              cx={side / 2}
              cy={side / 2}
              r={r}
              stroke="rgba(0,0,0,0.3)" // a dark track keeps the white ring readable on light art, with no scrim
              strokeWidth={stroke}
              fill="none"
            />
            <Circle
              cx={side / 2}
              cy={side / 2}
              r={r}
              stroke="#fff"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${c * frac} ${c}`}
              fill="none"
            />
          </Svg>
        ) : (
          <Icon name="pause" size={Math.round(side * 0.42)} color="#fff" />
        )}
      </View>
    </Tile>
  )
}
