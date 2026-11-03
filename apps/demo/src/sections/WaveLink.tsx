import { useState } from 'react'
import { type Theme, type WaveTileData, WaveWidget } from '@lazarus-ui/native'
import type { WaveChannel } from '@lazarus-ui/core'
import { Block, box, Spec } from '../kit'

// The user's real Wave Link set-up (2026-11): two mixes for the switch, six channels, a Wave:XLR.
const CH = (id: string, name: string, glyph: string, p: number, s: number): WaveChannel => ({
  id,
  name,
  glyph,
  apps: [],
  mixes: { p: { level: p, muted: false }, s: { level: s, muted: false } },
  effects: [],
})
const START: WaveTileData = {
  view: 'mixer',
  conn: 'ok',
  mixes: [
    { id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: false },
    { id: 's', name: 'Stream Mix', glyph: 'podcasts', level: 65, muted: false },
  ],
  channels: [
    CH('sys', 'System', 'computer', 80, 40),
    CH('mic', 'Wave:XLR', 'mic', 70, 85),
    CH('game', 'Game', 'sports_esports', 65, 55),
    CH('music', 'Music', 'music_note', 30, 20),
    CH('web', 'Browser', 'public', 50, 0),
    CH('chat', 'Voice chat', 'forum', 90, 60),
  ],
  outputs: [
    // The user's real outputs (2026-11), as Wave Link names them.
    { id: 'hp', name: 'Speakers (2- Logitech G733 Gaming Headset)', glyph: '', level: 72, muted: false, mixId: 'p' },
    { id: 'spk', name: 'Echo Cancelling Speakerphone (Logi Dock)', glyph: '', level: 40, muted: false, mixId: 'p' },
    { id: 'obs', name: 'Speakers (Steam Streaming Speakers)', glyph: '', level: 100, muted: false, mixId: 's' },
    { id: 'xlr', name: '2- Elgato Wave:XLR', glyph: '', level: 90, muted: false, mixId: '' },
    {
      id: 'omen',
      name: '1 - OMEN 27i IPS (AMD High Definition Audio Device)',
      glyph: '',
      level: 80,
      muted: false,
      mixId: '',
    },
    { id: 'spdif', name: 'SPDIF Interface (Realtek USB2.0 Audio)', glyph: '', level: 100, muted: false, mixId: '' },
    { id: 'ocu', name: 'Headphones (Oculus Virtual Audio Device)', glyph: '', level: 100, muted: false, mixId: '' },
    { id: 'stmic', name: 'Speakers (Steam Streaming Microphone)', glyph: '', level: 100, muted: false, mixId: '' },
  ],
  mic: {
    name: 'Wave:XLR',
    wave: true,
    muted: false,
    gain: 62,
    gainText: '+46 dB',
    bal: -20,
    lock: false,
    fx: [
      { id: 'clip', name: 'Clipguard', on: true },
      { id: 'low', name: 'Low cut', on: false },
    ],
  },
  main: 'hp',
  mix: 'p',
  step: 5,
}

/** Wave Link tiles on live demo state: faders move, mutes / main output / lock / effects toggle. */
export function WaveLinkDemo({ t }: { t: Theme }) {
  const [d, setD] = useState(START)
  const onInput = (p: Record<string, unknown>) =>
    setD((s) => {
      const n: WaveTileData = structuredClone(s)
      // `ch:<id>:<mix>` / `mix:<id>` / `out:<id>` → the object that holds that level and mute.
      const at = (target: string): { level: number; muted: boolean } | undefined => {
        const [k, a, b] = target.split(':')
        if (k === 'ch') return n.channels.find((c) => c.id === a)?.mixes[b]
        if (k === 'mix') return n.mixes.find((m) => m.id === a)
        if (k === 'out') return n.outputs.find((o) => o.id === a)
      }
      const set = p.set as { target: string; v: number } | undefined
      if (set) {
        const x = at(set.target)
        if (x) x.level = set.v
        if (set.target === 'gain' && n.mic)
          n.mic = { ...n.mic, gain: set.v, gainText: `+${Math.round(set.v * 0.75)} dB` }
        if (set.target === 'bal' && n.mic) n.mic.bal = set.v
      }
      if (typeof p.mute === 'string') {
        const x = at(p.mute)
        if (x) x.muted = !x.muted
        if (p.mute === 'mic' && n.mic) n.mic.muted = !n.mic.muted
      }
      if (typeof p.main === 'string') n.main = p.main
      if (p.lock && n.mic) n.mic.lock = !n.mic.lock
      if (typeof p.fx === 'string' && n.mic) n.mic.fx = n.mic.fx.map((f) => (f.id === p.fx ? { ...f, on: !f.on } : f))
      return n
    })
  const W = (view: WaveTileData['view'], w: number, h: number, x: Partial<WaveTileData> = {}) => (
    <WaveWidget t={t} box={box(w, h)} data={{ ...d, view, ...x }} onInput={onInput} />
  )
  return (
    <>
      <Block t={t} title="Mixer" meta="drag faders · tap the value pill / mute · switch mix · page">
        <Spec t={t} w={4} h={4} label="4×4 · six fit">
          {W('mixer', 4, 4)}
        </Spec>
        <Spec t={t} w={4} h={2} label="4×2">
          {W('mixer', 4, 2)}
        </Spec>
        <Spec t={t} w={2} h={2} label="2×2 · paged">
          {W('mixer', 2, 2)}
        </Spec>
        <Spec t={t} w={2} h={4} label="2×4">
          {W('mixer', 2, 4)}
        </Spec>
        <Spec t={t} w={4} h={2} label="Wave Link closed">
          {W('mixer', 4, 2, { conn: 'closed' })}
        </Spec>
      </Block>
      <Block t={t} title="Channel · Mix · Output faders" meta="1×2 · 1×3 · 1×4 · 2×1 · 3×1 · 4×1 · 2×2">
        <Spec t={t} w={1} h={2} label="1×2">
          {W('fader', 1, 2, { fkind: 'ch', fid: 'music' })}
        </Spec>
        <Spec t={t} w={1} h={3} label="1×3">
          {W('fader', 1, 3, { fkind: 'ch', fid: 'music' })}
        </Spec>
        <Spec t={t} w={1} h={4} label="1×4 · mix">
          {W('fader', 1, 4, { fkind: 'mix', fid: 's' })}
        </Spec>
        <Spec t={t} w={2} h={1} label="2×1">
          {W('fader', 2, 1, { fkind: 'ch', fid: 'game' })}
        </Spec>
        <Spec t={t} w={3} h={1} label="3×1 · output">
          {W('fader', 3, 1, { fkind: 'out', fid: 'hp' })}
        </Spec>
        <Spec t={t} w={4} h={1} label="4×1">
          {W('fader', 4, 1, { fkind: 'ch', fid: 'chat' })}
        </Spec>
        <Spec t={t} w={2} h={2} label="2×2">
          {W('fader', 2, 2, { fkind: 'ch', fid: 'music' })}
        </Spec>
        <Spec t={t} w={1} h={3} label="Removed">
          {W('fader', 1, 3, { fkind: 'ch', fid: 'gone' })}
        </Spec>
      </Block>
      <Block t={t} title="Mic · Output switch" meta="mute · gain · Mic/PC balance · lock · effects · A ↔ B · list">
        <Spec t={t} w={1} h={1} label="1×1">
          {W('mic', 1, 1)}
        </Spec>
        <Spec t={t} w={2} h={1} label="2×1">
          {W('mic', 2, 1)}
        </Spec>
        <Spec t={t} w={2} h={2} label="2×2">
          {W('mic', 2, 2)}
        </Spec>
        <Spec t={t} w={1} h={3} label="1×3">
          {W('mic', 1, 3)}
        </Spec>
        <Spec t={t} w={2} h={4} label="2×4">
          {W('mic', 2, 4)}
        </Spec>
        <Spec t={t} w={1} h={1} label="Switch 1×1">
          {W('outsw', 1, 1, { pick: ['hp', 'spk'] })}
        </Spec>
        <Spec t={t} w={2} h={1} label="Switch 2×1">
          {W('outsw', 2, 1, { pick: ['hp', 'spk'] })}
        </Spec>
        <Spec t={t} w={1} h={1} label="1×1 · 4 offered">
          {W('outsw', 1, 1, { pick: ['hp', 'spk', 'xlr', 'omen'] })}
        </Spec>
        <Spec t={t} w={2} h={1} label="2×1 · all 8">
          {W('outsw', 2, 1)}
        </Spec>
        <Spec t={t} w={2} h={2} label="2×2 · 2 offered">
          {W('outsw', 2, 2, { pick: ['hp', 'spk'] })}
        </Spec>
        <Spec t={t} w={2} h={2} label="2×2 · all 8 (paged)">
          {W('outsw', 2, 2)}
        </Spec>
        <Spec t={t} w={4} h={2} label="4×2 · 2 offered">
          {W('outsw', 4, 2, { pick: ['hp', 'spk'] })}
        </Spec>
        <Spec t={t} w={4} h={2} label="4×2 · 5 offered">
          {W('outsw', 4, 2, { pick: ['hp', 'spk', 'xlr', 'omen', 'spdif'] })}
        </Spec>
        <Spec t={t} w={4} h={2} label="Main not offered">
          {W('outsw', 4, 2, { pick: ['spk', 'xlr'] })}
        </Spec>
        <Spec t={t} w={4} h={4} label="4×4 · all 8">
          {W('outsw', 4, 4)}
        </Spec>
      </Block>
    </>
  )
}
