import {
  faderTileIn,
  type WaveChannel,
  type WaveConn,
  type WaveMicState,
  type WaveMix,
  type WaveOutput,
  type WaveVM,
  type WvAct,
  type WvIcon,
  type WvItem,
  type WvStack,
  type WvTok,
  waveFaderTile,
  waveMicTile,
  waveMixer,
  waveOutSwitch,
} from '../../engine'
import { useContext, useEffect, useState } from 'react'
import { Image, Pressable, Text, View, type ViewStyle } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { Tile, TileStateContext } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { Msg } from './spotifyParts'
import { WaveFader } from './WaveFader'
import { SizedTile } from '../SizedTile'
import { WaveSheet } from './WaveSheet'
import { useWaveEngine } from './WaveSized'

const cells = (px: number) => Math.max(1, Math.round((px + 16) / 90))
const LIGHT = '#f7f6fb'
const tok = (t: Theme, k: WvTok | undefined, d = 'transparent') =>
  !k || k === 'none' ? d : k === 'light' ? LIGHT : t[k]
const flexOf = (f: number | 'shrink' | undefined): ViewStyle =>
  f === undefined ? { flexGrow: 0, flexShrink: 0 } : f === 'shrink' ? { flexGrow: 0, flexShrink: 1 } : { flex: f }

/** What a Wave Link tile asks of its host: a control's action, a fader's new value, a felt step. */
interface Handlers {
  onAct?: (a: WvAct) => void
  onSet?: (target: string, v: number) => void
  onStep?: (strength: 1 | 2) => void
}

/** A screen reader's name for an icon-only control; the rest (an effect, an output, a mix) are named by their text. */
const actLabel = (a: WvAct): string | undefined =>
  a.verb === 'mute'
    ? a.id === 'mic'
      ? 'Mute mic'
      : 'Mute'
    : a.verb === 'unmuteMix'
      ? 'Unmute mix'
      : a.verb === 'lock'
        ? 'Lock gain'
        : a.verb === 'page'
          ? `Page ${(a.n ?? 0) + 1}`
          : a.verb === 'open'
            ? 'Details'
            : undefined

/** Anything pressable inside a tile: sinks to .92 while pressed. */
function Press({
  act,
  h,
  style,
  children,
}: {
  act?: WvAct
  h: Handlers
  style?: ViewStyle
  children: React.ReactNode
}) {
  if (!act || !h.onAct) return <View style={style}>{children}</View>
  return (
    <Pressable
      onPress={() => h.onAct?.(act)}
      accessibilityRole="button"
      accessibilityLabel={actLabel(act)}
      style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.92 }] }]}
    >
      {children}
    </Pressable>
  )
}

function Pic({ t, ic, z, r }: { t: Theme; ic: WvIcon; z: number; r: number }) {
  if (ic.uri)
    return (
      <Image
        source={{ uri: ic.uri }}
        style={{ width: z, height: z, borderRadius: r, backgroundColor: tok(t, ic.bg) }}
      />
    )
  return (
    <View
      style={{
        width: z,
        height: z,
        borderRadius: r,
        backgroundColor: tok(t, ic.bg),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={ic.glyph} size={Math.round(z * 0.56)} color={tok(t, ic.fg, t.on)} />
    </View>
  )
}

function Item({ t, it, fg, h, col }: { t: Theme; it: WvItem; fg: string; h: Handlers; col: boolean }) {
  // Canon's text rows are `flex: 1`: in a column stack the web ignores that (the stack is as tall as its content),
  // but Yoga grows the row into all the height it's offered — the label swelled and pushed a horizontal fader to the
  // tile's bottom edge. In a column they only take the width.
  const grow: ViewStyle = col ? { alignSelf: 'stretch' } : { flex: 1 }
  switch (it.k) {
    case 'pill': {
      const bg = it.muted ? t.crit : t.s2
      const ink = it.muted ? t.onStatus : t.on
      return (
        <View
          style={{
            width: it.w ?? '100%',
            height: 30,
            padding: 3,
            borderRadius: 15,
            backgroundColor: bg,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Press act={it.open} h={h}>
            <Pic t={t} ic={it.ic} z={it.iz} r={Math.round(it.iz * 0.3)} />
          </Press>
          <Press
            act={it.mute}
            h={h}
            style={{ flex: 1, minWidth: 0, height: '100%', alignItems: 'center', justifyContent: 'center' }}
          >
            {it.muted ? (
              <Icon name="volume_off" size={16} color={ink} />
            ) : (
              <Text
                style={{
                  fontFamily: FONT.monoBold,
                  fontSize: 12.5,
                  fontWeight: '700',
                  letterSpacing: -0.6,
                  color: ink,
                }}
              >
                {it.value}
              </Text>
            )}
          </Press>
        </View>
      )
    }
    case 'ic':
      return (
        <Press act={it.act} h={h}>
          <Pic t={t} ic={it.ic} z={it.z} r={Math.round(it.z * 0.3)} />
        </Press>
      )
    case 'tx':
      return (
        <Text
          numberOfLines={1}
          style={[
            flexOf(it.flex),
            {
              fontFamily: it.mono ? FONT.monoBold : it.fw >= 700 ? FONT.uiBold : FONT.uiMed,
              fontSize: it.fs,
              fontWeight: it.fw >= 700 ? '700' : '600',
              letterSpacing: it.mono ? -it.fs * 0.05 : -it.fs * 0.01,
              color: it.tone === 'on' ? fg : tok(t, it.tone),
              textAlign: it.ta ?? 'center',
              minWidth: 0,
              maxWidth: '100%',
            },
          ]}
        >
          {it.txt}
        </Text>
      )
    case 'tl':
      return (
        <View
          style={{
            ...grow,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 8,
            minWidth: 0,
          }}
        >
          <Text
            numberOfLines={1}
            style={{ flexShrink: 1, fontFamily: FONT.uiBold, fontSize: it.fs, fontWeight: '700', color: fg }}
          >
            {it.t1}
          </Text>
          <Text
            numberOfLines={1}
            style={{
              flexShrink: 0,
              fontFamily: it.mono2 ? FONT.monoBold : FONT.uiMed,
              fontSize: it.fs,
              fontWeight: '600',
              color: tok(t, it.tone2),
            }}
          >
            {it.t2}
          </Text>
        </View>
      )
    case 'tt':
      return (
        <View style={{ ...grow, minWidth: 0, gap: 1 }}>
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FONT.uiBold,
              fontSize: it.fs,
              fontWeight: '700',
              letterSpacing: -it.fs * 0.015,
              color: fg,
            }}
          >
            {it.t1}
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: it.fs2, color: tok(t, it.tone2) }}>
            {it.t2}
          </Text>
        </View>
      )
    case 'btn': {
      const ink = tok(t, it.fg, t.on)
      return (
        <Press
          act={it.act}
          h={h}
          style={{
            ...flexOf(it.flex),
            height: it.h,
            width: it.w === 'fill' ? '100%' : it.w,
            paddingHorizontal: it.pad ?? 0,
            borderRadius: it.r,
            backgroundColor: tok(t, it.bg),
            opacity: it.op ?? 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            overflow: 'hidden',
          }}
        >
          {it.glyph ? <Icon name={it.glyph} size={it.gfs} color={ink} /> : null}
          {it.txt ? (
            <Text
              numberOfLines={1}
              style={{
                fontFamily: it.mono ? FONT.monoBold : FONT.uiBold,
                fontSize: it.fs,
                fontWeight: '700',
                letterSpacing: -0.3,
                color: ink,
              }}
            >
              {it.txt}
            </Text>
          ) : null}
        </Press>
      )
    }
    case 'seg':
      return (
        <View
          style={{
            flexShrink: 1,
            height: it.h,
            padding: 3,
            borderRadius: 99,
            backgroundColor: t.s2,
            flexDirection: 'row',
            gap: 2,
            minWidth: 0,
          }}
        >
          {it.opts.map((o) => (
            <Press
              key={o.label}
              act={o.act}
              h={h}
              style={{
                flexGrow: 1, // grow, never squeeze the label (a content-sized row has no room to share)
                paddingHorizontal: 11,
                borderRadius: o.on ? 10 : 99,
                backgroundColor: o.on ? t.primary : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: FONT.uiBold,
                  fontSize: 12,
                  fontWeight: '700',
                  color: o.on ? t.onPrimary : t.onVar,
                }}
              >
                {o.label}
              </Text>
            </Press>
          ))}
        </View>
      )
    case 'dots':
      // A static position marker (the output switch's place in its list): narrow pills, nothing to press.
      if (it.small)
        return (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            {Array.from({ length: it.n }, (_, i) => (
              <View
                key={i}
                style={{
                  width: i === it.at ? 14 : 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: i === it.at ? t.primary : t.track,
                }}
              />
            ))}
          </View>
        )
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {Array.from({ length: it.n }, (_, i) => (
            <Press key={i} act={{ verb: 'page', n: i }} h={h} style={{ paddingVertical: 8, paddingHorizontal: 3 }}>
              <View
                style={{
                  width: i === it.at ? 18 : 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: i === it.at ? t.primary : t.track,
                }}
              />
            </Press>
          ))}
        </View>
      )
    case 'sp':
      return <View style={{ flex: 1 }} />
    case 'gone':
      return (
        <View
          style={[
            flexOf(it.flex),
            {
              width: '100%',
              borderRadius: 12,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: t.outline,
              alignItems: 'center',
              justifyContent: 'center',
              padding: 6,
              minHeight: 0,
            },
          ]}
        >
          <Text
            style={{
              fontFamily: FONT.uiMed,
              fontSize: 10.5,
              fontWeight: '600',
              lineHeight: 13,
              color: t.onVar,
              textAlign: 'center',
            }}
          >
            {it.txt}
          </Text>
        </View>
      )
    case 'f':
      return (
        <WaveFader
          t={t}
          fd={it.fd}
          locked={it.locked}
          onChange={h.onSet ? (v) => h.onSet?.(it.target, v) : undefined}
          onStep={h.onStep}
          style={it.flex !== undefined ? flexOf(it.flex) : undefined}
        />
      )
  }
}

function Stack({ t, sk, fg, h }: { t: Theme; sk: WvStack; fg: string; h: Handlers }) {
  const style: ViewStyle = {
    ...flexOf(sk.flex),
    flexDirection: sk.dir,
    width: sk.w,
    height: sk.h ?? (sk.fill ? '100%' : undefined),
    gap: sk.gap,
    alignItems: sk.ai,
    justifyContent: sk.jc,
    opacity: sk.op ?? 1,
    backgroundColor: tok(t, sk.bg),
    borderRadius: sk.r,
    ...(sk.ring ? { borderWidth: 2, borderColor: tok(t, sk.ring) } : null),
    paddingHorizontal: sk.pad?.[1],
    paddingVertical: sk.pad?.[0],
    minWidth: 0,
    minHeight: 0,
  }
  return (
    <Press act={sk.act} h={h} style={style}>
      {sk.items.map((it, i) => (
        <Item key={i} t={t} it={it} fg={fg} h={h} col={sk.dir !== 'row'} />
      ))}
    </Press>
  )
}

/** Paints a `WaveVM` (canon Block - Tile `isWv`): groups → stacks → items. */
export function WaveTile({ t, box, vm, ...h }: { t: Theme; box: WidgetBox; vm: WaveVM } & Handlers) {
  const cw = cells(box.width)
  const ch = cells(box.height)
  // The PC lifts a hovered tile to --s2 (canon "Hover · PC"): the tile's own --s2 rows / buttons step up to --s3, or
  // they'd melt into it.
  const hover = useContext(TileStateContext).hover
  if (vm.msg)
    return (
      <Tile t={t} style={box}>
        <Msg t={t} cw={cw} ch={ch} icon={vm.msg.glyph} title={vm.msg.title} sub={vm.msg.sub || undefined} />
      </Tile>
    )
  const ti = hover ? { ...t, s2: t.s3 } : t
  const fg = tok(t, vm.fg, t.on)
  const [pt, pr, pb, pl] = vm.pad
  const body = (
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        paddingTop: pt,
        paddingRight: pr,
        paddingBottom: pb,
        paddingLeft: pl,
        gap: vm.gap,
        justifyContent: vm.center ? 'center' : 'flex-start',
      }}
    >
      {vm.groups.map((g, i) => (
        <View
          key={i}
          style={{
            ...flexOf(g.flex),
            height: g.h,
            flexDirection: 'row',
            gap: g.gap,
            alignItems: g.ai,
            justifyContent: g.jc,
            minWidth: 0,
            minHeight: 0,
          }}
        >
          {g.stacks.map((sk, j) => (
            <Stack key={j} t={ti} sk={sk} fg={fg} h={h} />
          ))}
        </View>
      ))}
      {vm.ban ? (
        <Pressable
          onPress={() => vm.ban && h.onAct?.(vm.ban.act)}
          style={{
            position: 'absolute',
            alignSelf: 'center',
            top: '55%',
            marginTop: -20,
            height: 40,
            paddingLeft: 12,
            paddingRight: 16,
            borderRadius: 20,
            backgroundColor: t.crit,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Icon name="volume_off" size={20} color={t.onStatus} />
          <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.onStatus }}>
            {vm.ban.txt}
            <Text style={{ fontFamily: FONT.uiMed, fontWeight: '600', opacity: 0.8 }}> · tap to unmute</Text>
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
  return (
    <Tile
      t={t}
      style={box}
      tint={vm.bg ? tok(t, vm.bg) : undefined}
      alert={false}
      onPress={vm.tap && h.onAct ? () => vm.tap && h.onAct?.(vm.tap) : undefined}
    >
      {body}
    </Tile>
  )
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
  const b = { w: cells(box.width), h: cells(box.height), width: box.width, height: box.height }
  const met = live?.m
  const channels = (data.channels ?? []).map((c) => ({ ...c, uri: assets?.[c.id], meter: met?.[c.id] }))
  const mic = data.mic && met?.mic ? { ...data.mic, meter: met.mic } : data.mic
  const mix = mixPick ?? data.mix ?? data.mixes?.[0]?.id ?? ''
  // Mixer, fader and mic are drawn by the sizing engine; the output switch and status messages below.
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
  const vm =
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
          : waveFaderTile(b, faderTileIn(data.fkind ?? 'ch', data.fid ?? '', data.mix ?? mix, s))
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
