import { type WaveChannel, type WaveConn, type WaveTileData, WaveWidget } from '@lazarus-ui/tiles'
import { bool, type Entry, list, n, num, on, pick, str, text, type Values } from '../schema'

// Elgato Wave Link: the mixer, one fader, the mic and the output switch. Demo data only.

const GLYPHS = ['computer', 'mic', 'sports_esports', 'music_note', 'public', 'forum']
const OUTPUTS = 'Headset, Speakerphone, Stream speakers, Wave:XLR, Monitor, SPDIF'

function channels(v: Values): WaveChannel[] {
  return list(v, 'channels')
    .slice(0, n(v, 'count'))
    .map((name, i) => ({
      id: `c${i}`,
      name,
      glyph: GLYPHS[i % GLYPHS.length],
      apps: i === 2 ? ['cs2.exe', 'steam.exe'] : [],
      mixes: {
        p: { level: [80, 70, 65, 30, 50, 90][i % 6], muted: on(v, 'chMuted') && i === 1 },
        s: { level: [40, 85, 55, 20, 0, 60][i % 6], muted: false },
      },
      effects: i === 1 ? [{ id: 'nr', name: 'Noise removal', on: true }] : [],
      meter: on(v, 'meters') ? ([55 - i * 6, 50 - i * 6] as [number, number]) : undefined,
      hue: on(v, 'hues') ? [210, 30, 140, 280, 190, 340][i % 6] : undefined,
    }))
}

function data(v: Values): WaveTileData {
  const chs = channels(v)
  const outs = list(v, 'outputs')
    .slice(0, n(v, 'outCount'))
    .map((name, i) => ({
      id: `o${i}`,
      name,
      glyph: '',
      level: [72, 40, 100, 90, 80, 100][i % 6],
      muted: false,
      mixId: i < 2 ? 'p' : i === 2 ? 's' : '',
      gone: on(v, 'gone') && i === 1,
    }))
  const fkind = str(v, 'fkind') as 'ch'
  return {
    view: str(v, 'view') as 'mixer',
    conn: str(v, 'conn') as WaveConn,
    mixes: [
      { id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: on(v, 'mixMuted') },
      { id: 's', name: 'Stream Mix', glyph: 'podcasts', level: 65, muted: false },
    ],
    channels: chs,
    outputs: outs,
    mic: on(v, 'mic')
      ? {
          name: str(v, 'micName'),
          wave: on(v, 'waveHw'),
          muted: on(v, 'micMuted'),
          gain: n(v, 'gain'),
          db: on(v, 'waveHw') ? 75 : undefined,
          bal: n(v, 'bal'),
          lock: on(v, 'lock'),
          fx: [
            { id: 'clip', name: 'Clipguard', on: true },
            { id: 'low', name: 'Low cut', on: false },
          ],
        }
      : null,
    main: outs[n(v, 'main')]?.id,
    mix: str(v, 'mix'),
    fkind,
    fid: fkind === 'ch' ? chs[0]?.id : fkind === 'mix' ? 'p' : outs[0]?.id,
    step: n(v, 'step'),
    dbStep: n(v, 'dbStep'),
    meters: on(v, 'meters'),
    compact: on(v, 'compact'),
    label: str(v, 'label') === 'both' ? undefined : (str(v, 'label') as 'icon'),
    hide: [...(on(v, 'hideBal') ? ['bal' as const] : []), ...(on(v, 'hideFx') ? ['fx' as const] : [])],
  }
}

export const WAVE: Entry[] = [
  {
    id: 'wave',
    name: 'Wave Link',
    group: 'Wave Link',
    icon: 'graphic_eq',
    size: [4, 2],
    fields: [
      pick('view', 'View', ['mixer', 'fader', 'mic', 'outsw']),
      pick('conn', 'Connection', ['ok', 'connecting', 'closed']),
      pick('mix', 'Mix', ['p', 's']),
      bool('mixMuted', 'Personal mix muted', false),
      text('channels', 'Channels', 'System, Wave:XLR, Game, Music, Browser, Voice chat'),
      num('count', 'Channels shown', 6, 0, 6),
      bool('chMuted', 'Second channel muted', false),
      bool('hues', 'Channel colours', true),
      bool('meters', 'Level meters', false),
      bool('compact', 'Compact columns', false),
      pick('label', 'Column head', ['both', 'icon', 'name']),
      pick('fkind', 'Fader target', ['ch', 'mix', 'out']),
      num('step', 'Step %', 5, 1, 25),
      text('outputs', 'Outputs', OUTPUTS),
      num('outCount', 'Outputs shown', 4, 0, 6),
      num('main', 'Main output', 0, 0, 5),
      bool('gone', 'Second output unplugged', false),
      bool('mic', 'Mic connected', true),
      text('micName', 'Mic', 'Wave:XLR', 'mic'),
      bool('waveHw', 'Wave hardware', true, 'mic'),
      bool('micMuted', 'Mic muted', false, 'mic'),
      num('gain', 'Gain', 62, 0, 100, 1, 'mic'),
      num('dbStep', 'Gain step, dB', 1, 1, 5, 1, 'mic'),
      num('bal', 'Mic/PC balance', -20, -100, 100, 5, 'mic'),
      bool('lock', 'Gain locked', false, 'mic'),
      bool('hideBal', 'Hide balance', false, 'mic'),
      bool('hideFx', 'Hide effects', false, 'mic'),
      bool('iconsOut', 'Glyphs outlined', false),
    ],
    render: ({ t, box, cell, v }) => (
      <WaveWidget t={t} box={box} cell={cell} data={data(v)} iconsOut={on(v, 'iconsOut')} channelHues={on(v, 'hues')} />
    ),
  },
]
