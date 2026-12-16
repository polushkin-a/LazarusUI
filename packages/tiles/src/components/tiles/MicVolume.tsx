import { KINDS, frameTile, type SliderSource } from '../../engine'
import { useEffect, useRef, useState } from 'react'
import type { Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '@lazarus-ui/native'
import { useTileText } from '../text'
import type { WidgetBox } from './helpers'
import { MAX_VOL } from './voiceGridParts'

/** After a drag the shown value stays until the plugin echoes it (or this long), so the handle doesn't jump back. */
const HOLD_MS = 700
/** A 0–200 fader (Discord) sends at most this often while dragging. */
const SEND_MS = 250

export interface MicVolumeProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the tile's radius and layout follow it. */
  cell?: number
  /** 0–max (%); 100 is unity. */
  volume?: number
  /** A muted input reads muted (greyed fader, volume_off); an output never is. */
  muted?: boolean
  /** 'input' (mic) or 'output' (speakers/headphones) — one tile serves both. */
  channel?: 'input' | 'output'
  /** The tile's name (default Mic / Output). */
  name?: string
  /** Debounced 250 ms while dragging on a 0–200 fader; every step at once on a 0–100 one. Echo it back as `volume`. */
  onVolume?: (volume: number) => void
  /** The mute button (layouts that have one). */
  onMute?: () => void
  /** Top of the scale — 200 (Discord's boost, the default) or 100 for a plain 0–100% volume. */
  max?: number
  /** Glyph override (default: mic / headphones by channel). */
  icon?: string
  /** The fader's notch, % (tile setting; default 5). */
  step?: number
  /** Each step crossed (1), or an end reached (2) — haptic + click. */
  onStep?: (strength: 1 | 2) => void
  /** Tile setting «Icons outside»: the icon as a button beside the fader on big tiles. */
  iconsOut?: boolean
  /** Whose volume it is (Media / Spotify): the engine draws each its own way per footprint. */
  source?: SliderSource
}

/**
 * A volume tile (canon «Tile sizing» §01, the Slider kind): one fat fader with the icon and value inside it, laid out
 * for the tile's box by the sizing engine. Shared by Spotify / Media volume (0–100) and Discord mic / output (0–200).
 */
export function MicVolume({
  t,
  box,
  cell = 74,
  volume = 100,
  muted: mutedIn = false,
  channel = 'input',
  name,
  onVolume,
  onMute,
  max = MAX_VOL,
  icon,
  step = 5,
  onStep,
  iconsOut,
  source,
}: MicVolumeProps) {
  const scale = useTileScale()
  const text = useTileText()
  const isOutput = channel === 'output'
  const [drag, setDrag] = useState<number | null>(null)
  // A finger on the fader (until it rests HOLD_MS): the value gets the room before the icon.
  const [active, setActive] = useState(false)
  const timers = useRef<{ hold?: ReturnType<typeof setTimeout>; send?: ReturnType<typeof setTimeout> }>({})
  // A value still waiting on the send debounce, and the newest callback: a tile leaving the screen (page swiped, edit
  // mode left) sends what the finger last set rather than dropping it.
  const unsent = useRef<number | null>(null)
  const send = useRef(onVolume)
  send.current = onVolume
  useEffect(
    () => () => {
      clearTimeout(timers.current.hold)
      clearTimeout(timers.current.send)
      if (unsent.current !== null) send.current?.(unsent.current)
    },
    [],
  )
  // The echo arrived: the plugin's value is ours again.
  useEffect(() => {
    if (drag !== null && volume === drag) setDrag(null)
  }, [volume, drag])

  const shown = drag ?? volume
  const notch = Math.max(1, step || 0) // 0 / NaN would make every value NaN
  const title = name ?? (isOutput ? text.output : text.mic)
  const frame = frameTile(KINDS.slider, box.width, box.height, {
    scale,
    text,
    cell,
    iconsOut,
    d: {
      name: title,
      g: icon ?? (isOutput ? 'headphones' : 'mic'),
      v: Math.max(0, Math.min(1, shown / max)),
      val: String(shown),
      muted: mutedIn && !isOutput,
      s200: max > 100,
      drag: active,
      id: source,
    },
  })

  const onFader = (_: string, v: number) => {
    const next = Math.max(0, Math.min(max, Math.round((v * max) / notch) * notch))
    if (next === shown) return
    onStep?.(next === 0 || next === max ? 2 : 1)
    setDrag(next)
    setActive(true)
    clearTimeout(timers.current.hold)
    timers.current.hold = setTimeout(() => {
      setDrag(null)
      setActive(false)
    }, HOLD_MS)
    if (max <= 100) onVolume?.(next)
    else {
      clearTimeout(timers.current.send)
      unsent.current = next
      timers.current.send = setTimeout(() => {
        unsent.current = null
        onVolume?.(next)
      }, SEND_MS)
    }
  }

  return (
    <SizedTile
      t={t}
      box={box}
      frame={frame}
      onFader={onVolume ? onFader : undefined}
      onTap={(id) => id === 'mute' && onMute?.()}
      labels={{ v: title, mute: mutedIn && !isOutput ? text.unmuteNamed(title) : text.muteNamed(title) }}
      values={{ v: { now: Math.max(0, Math.min(1, shown / max)), step: notch / max, text: `${shown}%` } }}
    />
  )
}
