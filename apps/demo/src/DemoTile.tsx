import { Text, View } from 'react-native'
import { FONT, Icon, type Theme, Tile } from '@lazarus-ui/native'
import type { DemoItem } from './data'

/** Monospace digits are ~0.62em wide: the largest size at which `chars` fit into `room` px, capped at `max`. */
const fitFont = (chars: number, room: number, max: number) => Math.max(12, Math.min(max, room / (chars * 0.62)))

/**
 * A neutral sample tile for the grid demos: the library's `Tile` surface with an icon, a label and a value, laid out
 * for its box. The same on both grids (the DOM renders it through react-native-web). `tone`: `crit` tints it (the
 * alert state); `off` veils it (the disabled state).
 */
export function SampleTile({
  t,
  width,
  height,
  label,
  icon,
  value,
  tone,
}: {
  t: Theme
  width: number
  height: number
  label: string
  icon: string
  value?: string
  tone?: 'crit' | 'off'
}) {
  const small = Math.min(width, height) < 120
  const pad = small ? 12 : 16
  const crit = tone === 'crit'
  // A lone icon (an action) sits centred and larger; a reading puts its icon + label on top and the value below, or —
  // in a low, wide box — the label on the left and the value on the right of one row.
  const lone = !value
  const row = !lone && height < 90 && width >= 2 * height
  return (
    <Tile t={t} tint={crit ? t.critC : undefined} style={{ width, height }}>
      <View
        style={{
          flex: 1,
          padding: pad,
          flexDirection: row ? 'row' : 'column',
          justifyContent: lone ? 'center' : 'space-between',
          alignItems: lone || row ? 'center' : 'stretch',
          gap: 6,
        }}
      >
        <View
          style={{ flexDirection: lone ? 'column' : 'row', alignItems: 'center', gap: lone ? 6 : 8, flexShrink: 1 }}
        >
          <Icon name={icon} size={lone ? 26 : small ? 18 : 20} color={crit ? t.crit : lone ? t.on : t.onVar} />
          {width > 90 || lone ? (
            <Text
              numberOfLines={1}
              style={{ flexShrink: 1, fontFamily: FONT.uiMed, fontSize: small ? 12 : 13, color: t.onVar }}
            >
              {label}
            </Text>
          ) : null}
        </View>
        {value ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FONT.monoBold,
              fontSize: fitFont(
                value.length,
                row ? width / 2 - pad : width - 2 * pad,
                small ? 20 : Math.min(40, height / 3),
              ),
              letterSpacing: -0.5,
              color: crit ? t.crit : t.on,
            }}
          >
            {value}
          </Text>
        ) : null}
      </View>
      {tone === 'off' ? (
        <View
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: t.s1,
            opacity: 0.88,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="power_settings_new" size={22} color={t.onVar} />
        </View>
      ) : null}
    </Tile>
  )
}

/** One dashboard item of the grid demos as a sample tile. */
export function DemoTile({ t, item, width, height }: { t: Theme; item: DemoItem; width: number; height: number }) {
  return <SampleTile t={t} width={width} height={height} label={item.label} icon={item.icon} value={item.value} />
}
