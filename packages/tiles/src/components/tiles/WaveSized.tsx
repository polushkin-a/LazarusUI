import {
  type Frame,
  faderTileIn,
  frameTile,
  KINDS,
  type TileText,
  type WaveChannel,
  type WaveDrag,
  type WaveMicState,
  waveBalAt,
  waveFaderData,
  waveGainAt,
  waveLevelAt,
  waveMicData,
  waveMixerData,
  withText,
} from '../../engine'
import { useEffect, useRef, useState } from 'react'
import { useTileScale } from '@lazarus-ui/native'
import { useTileText } from '../text'
import type { WidgetBox } from './helpers'
import type { WaveTileData } from './WaveTile'
import type { ZoneValue } from '../sizedZones'

/** After a drag the shown value stays until it rests this long (the plugin echoes it meanwhile). */
const HOLD_MS = 700

/** Dragged values by target and the fader under a finger (its value gets the room before its icon). */
type Drag = WaveDrag & { set: (id: string, v: number) => void }
function useDrag(): Drag {
  const [vals, setVals] = useState<Record<string, number>>({})
  const [active, setActive] = useState<string | null>(null)
  const tm = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  useEffect(() => () => Object.values(tm.current).forEach(clearTimeout), [])
  const set = (id: string, v: number) => {
    setVals((d) => ({ ...d, [id]: v }))
    setActive(id)
    clearTimeout(tm.current[id])
    tm.current[id] = setTimeout(() => {
      setVals(({ [id]: _, ...rest }) => rest)
      setActive((a) => (a === id ? null : a))
    }, HOLD_MS)
  }
  return { vals, active, set }
}

export interface WaveEngineIn {
  box: WidgetBox
  cell: number
  iconsOut?: boolean
  /** Channels in their own colours (default; off when the tile has its own accent). */
  hues?: boolean
  data: WaveTileData
  /** The channels with their icons and meters merged in, the mic with its meter. */
  channels: WaveChannel[]
  mic: WaveMicState | null | undefined
  /** The mix this device shows, the mixer page, and their setters (this device's own). */
  mix: string
  page: number
  setMix: (id: string) => void
  setPage: (n: number) => void
  /** Open a channel's sheet (long press on its icon). */
  open: (ch: string, mix: string) => void
  onInput?: (payload: Record<string, unknown>) => void
  onStep?: (strength: 1 | 2) => void
}
export interface WaveEngine {
  frame: Frame
  onFader: (id: string, v: number) => void
  onTap: (id: string) => void
  onHold: (id: string) => void
  /** What a screen reader calls its zones, and reads its faders at (by zone id). */
  labels?: Record<string, string>
  values?: Record<string, ZoneValue>
}

/**
 * Wave Link's mixer, fader and mic drawn by the sizing engine. Null for what the engine
 * doesn't draw — the output switch and the status messages — which keep the old Wave Link renderer.
 */
export function useWaveEngine(o: WaveEngineIn): WaveEngine | null {
  const drag = useDrag()
  const scale = useTileScale()
  const text = useTileText()
  return withText(text, () => waveEngine(o, drag, scale, text))
}

function waveEngine(o: WaveEngineIn, drag: Drag, scale: number | undefined, text: TileText): WaveEngine | null {
  const d = o.data
  if (d.conn !== 'ok') return null
  const { box, cell, iconsOut } = o
  const met = !!d.meters
  const at = { scale, text, cell, met, iconsOut }
  /** A new value: shown at once (held while it rests), a step felt, sent. */
  const send = (target: string, v: number, prev: number, ends: [number, number] = [0, 100]) => {
    if (v === prev) return
    o.onStep?.(ends.includes(v) ? 2 : 1)
    drag.set(target, v)
    o.onInput?.({ set: { target, v } })
  }
  const mute = (target: string) => o.onInput?.({ mute: target })

  if (d.view === 'mixer') {
    const mix = d.mixes.find((m) => m.id === o.mix) ?? d.mixes[0]
    if (!mix) return null
    const md = waveMixerData({
      channels: o.channels,
      mixes: d.mixes,
      mix,
      show: d.show ?? o.channels.map((c) => c.id),
      page: o.page,
      drag,
      hues: o.hues,
    })
    const chOf = (id: string) => md.targets[Number(id.replace('mute.', ''))] ?? ''
    const labels: Record<string, string> = { mix: mix.muted ? text.unmuteMix : mix.name }
    md.channels.forEach((c, i) => {
      labels[i] = c.name
      labels[`mute.${i}`] = c.muted ? text.unmuteNamed(c.name) : text.muteNamed(c.name)
    })
    return {
      labels,
      frame: frameTile(KINDS.mixer, box.width, box.height, { ...at, d: md }),
      onFader: (id, v) => {
        const tg = md.targets[Number(id)]
        if (tg) send(tg, waveLevelAt(v, d.step), Number(md.channels[Number(id)].val))
      },
      onTap: (id) => {
        if (id === 'page') return o.setPage(o.page + 1)
        if (id === 'mix') {
          if (mix.muted) return mute(`mix:${mix.id}`)
          return o.setMix(d.mixes[(d.mixes.indexOf(mix) + 1) % d.mixes.length].id)
        }
        const tg = chOf(id)
        if (tg) mute(tg)
      },
      onHold: (id) => {
        const tg = chOf(id)
        if (tg) o.open(tg.split(':')[1], mix.id)
      },
    }
  }

  if (d.view === 'fader') {
    const mixId = d.mix ?? o.mix
    const fin = faderTileIn(d.fkind ?? 'ch', d.fid ?? '', mixId, {
      conn: d.conn,
      channels: o.channels,
      mixes: d.mixes,
      outputs: d.outputs,
      step: d.step,
      meters: d.meters,
    })
    const sd = waveFaderData(fin, drag, o.hues !== false)
    if (!sd) return null
    return {
      labels: { v: sd.name, mute: sd.muted ? text.unmuteNamed(sd.name) : text.muteNamed(sd.name) },
      frame: frameTile(KINDS.slider, box.width, box.height, { ...at, d: sd }),
      onFader: (_, v) => send(fin.target, waveLevelAt(v, d.step), Number(sd.val)),
      onTap: (id) => id === 'mute' && mute(fin.target),
      onHold: (id) => {
        if (id === 'mute' && fin.kind === 'ch') o.open(d.fid ?? '', mixId)
      },
    }
  }

  if (d.view === 'mic' && o.mic) {
    const mic = o.mic
    const r = waveMicData(mic, { hide: d.hide, drag })
    const gainNow = drag.vals.gain ?? mic.gain
    const labels: Record<string, string> = {
      v: text.gain,
      gain: text.gain,
      mix: text.micPcMix,
      mute: mic.muted ? text.unmuteNamed(text.mic) : text.muteMic,
      lock: text.lockGain,
    }
    mic.fx.forEach((f, i) => {
      labels[`fx.${i}`] = f.name
    })
    const bal = drag.vals.bal ?? mic.bal ?? 0
    const values: Record<string, ZoneValue> = {
      ...(mic.db ? { gain: { text: text.dbPlus(Math.round((gainNow * mic.db) / 100)), fixed: !!mic.lock } } : {}),
      mix: { text: bal === 0 ? text.balCentre : bal < 0 ? text.balMic(-bal) : text.balPc(bal) },
    }
    const onTap = (id: string) => {
      if (id === 'mute') mute('mic')
      else if (id === 'lock') o.onInput?.({ lock: true })
      else if (id.startsWith('fx.')) o.onInput?.({ fx: mic.fx[Number(id.slice(3))]?.id })
    }
    if (r.kind === 'slider')
      return {
        labels,
        frame: frameTile(KINDS.slider, box.width, box.height, { ...at, d: r.d }),
        onFader: (_, v) => send('gain', waveLevelAt(v, d.step), gainNow),
        onTap,
        onHold: () => {},
      }
    return {
      labels,
      values,
      frame: frameTile(KINDS.mic, box.width, box.height, { ...at, d: r.d }),
      onFader: (id, v) => {
        if (id === 'mix') return send('bal', waveBalAt(v, d.step), drag.vals.bal ?? mic.bal ?? 0, [-100, 100])
        // A locked gain doesn't move (the lock button frees it).
        if (!mic.lock) send('gain', waveGainAt(v, mic.db as number, d.dbStep), gainNow)
      },
      onTap,
      onHold: () => {},
    }
  }
  return null
}
