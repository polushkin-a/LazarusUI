import { gapFor } from '@lazarus-ui/core'
import {
  faderTileIn,
  type WaveChannel,
  type WaveConn,
  type WaveMicState,
  type WaveMix,
  type WaveOutput,
  type WaveVM,
  type WvAct,
  actOf,
  WAVE_TILE,
  waveFaderTile,
  waveMicTile,
  waveMixer,
  waveOutSwitch,
  withText,
} from '../../engine'
import { useTileText } from '../text'
import { useEffect, useState } from 'react'
import type { Theme } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import { WaveSheet } from './WaveSheet'
import { useWaveEngine } from './WaveSized'

/** What a Wave Link tile asks of its host: a control's action, a fader's new value, a felt step. */
interface Handlers {
  onAct?: (a: WvAct) => void
  onSet?: (target: string, v: number) => void
  onStep?: (strength: 1 | 2) => void
}

/** Paints a `WaveVM` (canon Block - Tile `isWv`): groups → stacks → items. */
export function WaveTile({ t, box, vm, onAct, onSet, onStep }: { t: Theme; box: WidgetBox; vm: WaveVM } & Handlers) {
  const frame = useWidgetFrame(WAVE_TILE, box, { vm })
  const onTap = (id: string) => {
    const a = actOf(id)
    if (a) onAct?.(a)
  }
  return <SizedTile t={t} box={box} frame={frame} onTap={onAct ? onTap : undefined} onSet={onSet} onStep={onStep} />
}

// ── The plugin's tile: payload → VM, local mix / page, actions → plugin input ─────────────────────────────────
export interface WaveTileData {
  view: 'mixer' | 'fader' | 'mic' | 'outsw'
  conn: WaveConn
  mixes: WaveMix[]
  channels: WaveChannel[]
  outputs: WaveOutput[]
  mic?: WaveMicState | null
  main?: string
  /** The tile's settings, echoed: mixer channels + start mix; the fader's kind / target / mix; the outputs a switch
   * offers (empty = all; a 1×1 / 2×1 steps through them). */
  mix?: string
  show?: string[]
  fkind?: 'ch' | 'mix' | 'out'
  fid?: string
  pick?: string[]
  step?: number
  /** The mic gain's step on a dB (Wave) mic, 1…5 dB. */
  dbStep?: number
  meters?: boolean
  /** Mixer: short columns on a tall tile; a tall column's head as the icon only / the name only. */
  compact?: boolean
  label?: 'icon' | 'name'
  /** Mic: the blocks the tile leaves out (the Mic/PC balance, the effect buttons). */
  hide?: ('bal' | 'fx')[]
}

/**
 * A Wave Link plugin tile. `assets` holds the channel icons by channel id (sent once, apart from the level data).
 * Picking the mix and paging are this device's own; everything else goes to the plugin via `onInput`:
 * `{set:{target,v}}`, `{mute:target}`, `{main:id}`, `{lock:true}`, `{fx:id}`, `{chfx:{ch,id}}`. A channel's icon
 * opens the detail sheet (WaveSheet). `live.m` — level meters by channel id (and `mic`), 0…100 L/R — comes apart
 * from `data` (the plugin's `setLive`), so a meter tick doesn't resend the whole tile.
 */
export function WaveWidget({
  t,
  box,
  data,
  assets,
  live,
  onInput,
  onStep,
  cell = 74,
  iconsOut,
  channelHues,
}: {
  t: Theme
  box: WidgetBox
  /** The grid cell (the engine-drawn views' layout and radius follow it) and «Icons outside». */
  cell?: number
  iconsOut?: boolean
  /** Channels in their own colours (default true; false when the tile has its own accent). */
  channelHues?: boolean
  data: WaveTileData
  assets?: Record<string, string>
  live?: { m?: Record<string, [number, number]> }
  onInput?: (payload: Record<string, unknown>) => void
  onStep?: (strength: 1 | 2) => void
}) {
  const [mixPick, setMix] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [sheet, setSheet] = useState<{ ch: string; mix: string } | null>(null)
  // The output just tapped reads "Switching…" until Wave Link reports it main (or 3 s pass).
  const [pending, setPending] = useState<string | null>(null)
  useEffect(() => {
    if (!pending) return
    if (data.main === pending) return setPending(null)
    const tm = setTimeout(() => setPending(null), 3000)
    return () => clearTimeout(tm)
  }, [pending, data.main])
  const g = gapFor(cell)
  const cells = (px: number) => Math.max(1, Math.round((px + g) / (cell + g)))
  const b = { w: cells(box.width), h: cells(box.height), width: box.width, height: box.height }
  const met = live?.m
  const channels = (data.channels ?? []).map((c) => ({ ...c, uri: assets?.[c.id], meter: met?.[c.id] }))
  const mic = data.mic && met?.mic ? { ...data.mic, meter: met.mic } : data.mic
  const mix = mixPick ?? data.mix ?? data.mixes?.[0]?.id ?? ''
  // Mixer, fader and mic are drawn by the sizing engine; the output switch and status messages below.
  const text = useTileText()
  const eng = useWaveEngine({
    box,
    cell,
    iconsOut,
    hues: channelHues,
    data: { ...data, mixes: data.mixes ?? [], outputs: data.outputs ?? [] },
    channels,
    mic,
    mix,
    page,
    setMix,
    setPage,
    open: (ch, m) => setSheet({ ch, mix: m }),
    onInput,
    onStep,
  })
  const sheetEl = sheet ? (
    <WaveSheet
      t={t}
      ch={channels.find((c) => c.id === sheet.ch) ?? null}
      mixes={data.mixes ?? []}
      mix={sheet.mix}
      step={data.step}
      meters={data.meters}
      onPickMix={(m) => setSheet({ ...sheet, mix: m })}
      onClose={() => setSheet(null)}
      onInput={onInput}
      onStep={onStep}
    />
  ) : null
  if (eng)
    return (
      <>
        <SizedTile
          t={t}
          box={box}
          frame={eng.frame}
          onFader={onInput ? eng.onFader : undefined}
          onTap={eng.onTap}
          onHold={eng.onHold}
          labels={eng.labels}
          values={eng.values}
        />
        {sheetEl}
      </>
    )
  const s = {
    conn: data.conn,
    channels,
    mixes: data.mixes ?? [],
    outputs: data.outputs ?? [],
    step: data.step,
    meters: data.meters,
  }
  const vm = withText(text, () =>
    data.view === 'mixer'
      ? waveMixer(b, {
          ...s,
          mix,
          show: data.show ?? channels.map((c) => c.id),
          page,
          compact: data.compact,
          label: data.label,
        })
      : data.view === 'mic'
        ? waveMicTile(b, data.conn, mic ?? null, { ...s, dbStep: data.dbStep, hide: data.hide })
        : data.view === 'outsw'
          ? waveOutSwitch(b, data.conn, {
              outputs: s.outputs,
              mixes: s.mixes,
              main: data.main ?? '',
              pick: data.pick,
              page,
              pending: pending ?? undefined,
            })
          : waveFaderTile(b, faderTileIn(data.fkind ?? 'ch', data.fid ?? '', data.mix ?? mix, s)),
  )
  const onAct = (a: WvAct) => {
    if (a.verb === 'mix' && a.id) setMix(a.id)
    else if (a.verb === 'page') setPage(a.n ?? 0)
    else if (a.verb === 'open') {
      // the mixer's column gives the channel id; a fader tile its target — only a channel's opens the sheet
      const id = a.id ?? ''
      if (id.startsWith('ch:')) setSheet({ ch: id.split(':')[1], mix: id.split(':')[2] || mix })
      else if (!id.includes(':')) setSheet({ ch: id, mix })
    } else if (a.verb === 'unmuteMix') onInput?.({ mute: `mix:${a.id}` })
    else if (a.verb === 'mute') onInput?.({ mute: a.id })
    else if (a.verb === 'main') {
      setPending(a.id ?? null)
      onInput?.({ main: a.id })
    } else if (a.verb === 'lock') onInput?.({ lock: true })
    else if (a.verb === 'fx') onInput?.({ fx: a.id })
  }
  return (
    <>
      <WaveTile
        t={t}
        box={box}
        vm={vm}
        onAct={onAct}
        onSet={(target, v) => onInput?.({ set: { target, v } })}
        onStep={onStep}
      />
      {sheetEl}
    </>
  )
}
