import { useRef } from 'react'
import { View, Text } from 'react-native'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { Fader } from './Fader'
import { MAX_VOL } from './voiceGridParts'

// One fader geometry for both orientations: a 48px hit block around a 24px groove, the detent overhanging it.
const FADER_BOX = 48
const FADER_GROOVE = { inset: 12, detentInset: 6, radius: 12 }

export interface MicVolumeProps {
  t: Theme
  box: WidgetBox
  /** 0–200 (%); 100 is unity, past 150 reads warn. */
  volume?: number
  /** A muted input has no fader — it reads "Mic muted · Tap to unmute" (wire the tap on the grid). */
  muted?: boolean
  /** 'input' (mic) or 'output' (speakers/headphones) — one tile serves both. */
  channel?: 'input' | 'output'
  /** Debounced 250 ms while dragging; echo the confirmed value back through `volume`. */
  onVolume?: (volume: number) => void
  /** Top of the scale — 200 (Discord's boost, the default) or 100 for a plain 0–100% volume. */
  max?: number
  /** Glyph override (default: mic / headphones by channel). */
  icon?: string
  /** The fader's notch, % (tile setting; default 5). */
  step?: number
}

/**
 * Your own mic (or output) volume (canon isFader): an icon, a fader, the percentage. Wide tiles lay the fader
 * horizontal, tall ones vertical, so one widget covers both.
 */
export function MicVolume({
  t,
  box,
  volume = 100,
  muted: mutedIn = false,
  channel = 'input',
  onVolume,
  max = MAX_VOL,
  icon: iconName,
  step = 5,
}: MicVolumeProps) {
  const vol = volume
  const isOutput = channel === 'output'
  const muted = mutedIn && !isOutput
  const horizontal = box.width > box.height * 1.4
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const set = (v: number) => {
    if (sendTimer.current) clearTimeout(sendTimer.current)
    sendTimer.current = setTimeout(() => onVolume?.(v), 250)
  }

  if (muted) {
    return (
      <Tile t={t} style={box}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 }}>
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: 15,
              backgroundColor: t.critC,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="mic_off" size={23} color={t.crit} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text numberOfLines={1} style={{ fontFamily: FONT.uiBold, fontSize: 14, fontWeight: '700', color: t.crit }}>
              Mic muted
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, color: t.onVar }}>
              Tap to unmute
            </Text>
          </View>
        </View>
      </Tile>
    )
  }

  const icon = <Icon name={iconName ?? (isOutput ? 'headphones' : 'mic')} size={22} color={t.on} />
  const pctColor = vol === 0 ? t.crit : vol > 150 ? t.warn : t.on
  const pct = (
    <Text
      style={{
        minWidth: 44,
        textAlign: 'center',
        fontFamily: FONT.monoBold,
        fontSize: 15,
        fontWeight: '700',
        letterSpacing: -0.75,
        color: pctColor,
      }}
    >
      {vol}%
    </Text>
  )

  return (
    <Tile t={t} style={box}>
      {horizontal ? (
        // Icon over the value in one column, so the fader gets the rest of the width.
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            {icon}
            {pct}
          </View>
          <View style={{ flex: 1, height: FADER_BOX, minWidth: 0 }}>
            <Fader t={t} value={vol} max={max} step={step} orientation="h" onChange={set} {...FADER_GROOVE} />
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', gap: 10, paddingVertical: 14 }}>
          {icon}
          <View style={{ flex: 1, width: FADER_BOX, minHeight: 0 }}>
            <Fader t={t} value={vol} max={max} step={step} orientation="v" onChange={set} {...FADER_GROOVE} />
          </View>
          {pct}
        </View>
      )}
    </Tile>
  )
}
