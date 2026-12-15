import type { Theme } from '@lazarus-ui/native'
import {
  BarWidget,
  ButtonTile,
  ClockWidget,
  Feed,
  GraphWidget,
  LaunchWidget,
  MetricTile,
  MicVolume,
  NetWidget,
  SpeedometerWidget,
  ValueWidget,
  VerticalBarWidget,
  VoiceGrid,
  VoiceMixer,
} from '@lazarus-ui/tiles'
import { ART, BOOSTED, NINE, POG, USERS, wave } from '../data'
import { add, S } from './fixtureKit'

// ── metrics
const temp = (v: number | null) => ({ label: 'CPU temp', value: v, unit: '°C', warn: 75, crit: 85 })
const ALL = S('1x1', '2x1', '1x2', '2x2', '3x1', '4x1', '3x2', '4x2', '1x3', '2x3', '3x3', '4x4')
add('value-temp', ALL, (t, b) => <ValueWidget t={t} box={b} {...temp(62)} history={wave(60, 4)} />)
add('value-warn', S('1x1', '2x1', '2x2'), (t, b) => <ValueWidget t={t} box={b} {...temp(79)} />)
add('value-crit', S('2x1', '2x2'), (t, b) => <ValueWidget t={t} box={b} {...temp(91)} history={wave(88, 3)} />)
add('value-null', S('1x1', '2x1', '2x2'), (t, b) => <ValueWidget t={t} box={b} {...temp(null)} />)
add('value-fps', S('1x1', '2x1', '2x2', '4x2'), (t, b) => (
  <ValueWidget
    t={t}
    box={b}
    label="FPS"
    value={52}
    unit=""
    history={wave(55, 6)}
    sub={{ label: '1% low', value: 38 }}
    accent={t.warn}
  />
))
add('value-long', S('1x1', '2x1', '2x2'), (t, b) => (
  <ValueWidget t={t} box={b} label="Network download speed" value={1234.56} digits={2} unit="MB/s" />
))
add('bar-temp', ALL, (t, b) => <BarWidget t={t} box={b} {...temp(62)} />)
add('bar-warn', S('2x1', '2x2'), (t, b) => <BarWidget t={t} box={b} {...temp(78)} />)
add('bar-crit', S('2x1', '4x1'), (t, b) => <BarWidget t={t} box={b} {...temp(96)} label="GPU hotspot" />)
add('bar-load', S('2x1', '3x1', '4x1', '2x2', '1x2'), (t, b) => (
  <BarWidget t={t} box={b} label="GPU load" value={97} unit="%" mark />
))
add('bar-null', S('2x1', '2x2'), (t, b) => <BarWidget t={t} box={b} {...temp(null)} />)
add('vbar', S('1x2', '1x3', '1x4', '2x3'), (t, b) => (
  <VerticalBarWidget t={t} box={b} label="RAM" value={58} unit="%" mark />
))
add('vbar-warn', S('1x3', '1x4'), (t, b) => (
  <VerticalBarWidget t={t} box={b} label="Temp" value={80} unit="°C" warn={75} crit={85} />
))
add('vbar-null', S('1x3'), (t, b) => <VerticalBarWidget t={t} box={b} label="VRAM" value={null} unit="%" />)
add('gauge', S('1x1', '2x1', '2x2', '3x2', '3x3', '4x4', '2x3'), (t, b) => (
  <SpeedometerWidget t={t} box={b} label="GPU temp" value={71} unit="°C" warn={75} crit={85} />
))
add('gauge-crit', S('2x2', '3x3'), (t, b) => (
  <SpeedometerWidget t={t} box={b} label="CPU temp" value={91} unit="°C" warn={75} crit={85} />
))
add('gauge-null', S('2x2'), (t, b) => <SpeedometerWidget t={t} box={b} label="GPU temp" value={null} unit="°C" />)
const graph = (budget: boolean) => (t: Theme, b: { width: number; height: number }) => (
  <GraphWidget
    t={t}
    box={b}
    label="Frametime"
    value={7.1}
    unit="ms"
    digits={1}
    history={wave(8, 4)}
    budgetVal={budget ? 16.7 : undefined}
    subLabels={[
      { label: 'avg', value: '7.9' },
      { label: 'max', value: '13.8' },
    ]}
  />
)
add('graph', S('2x1', '2x2', '3x2', '4x2', '4x3', '2x3', '4x4'), graph(false))
add('graph-budget', S('2x2', '4x2', '4x3'), graph(true))
add('graph-area', S('2x2', '4x2'), (t, b) => (
  <GraphWidget
    t={t}
    box={b}
    label="CPU clock"
    value={4.62}
    unit="GHz"
    digits={2}
    history={wave(4.5, 0.2)}
    chartType="area"
  />
))
add('graph-null', S('2x2'), (t, b) => (
  <GraphWidget t={t} box={b} label="CPU clock" value={null} unit="GHz" history={[]} />
))
for (const viz of ['value', 'graph', 'bar', 'speedo'] as const)
  add(`metric-${viz}`, S('1x1', '2x1', '1x2', '2x2', '4x2', '2x4'), (t, b) => (
    <MetricTile
      t={t}
      box={b}
      viz={viz}
      data={{
        label: 'Frametime',
        val: '6.9',
        u: 'ms',
        sub: 'max',
        sv: '14.2',
        hist: wave(0.5, 0.2, 18).map((v) => Math.max(0, Math.min(1, v))),
        f: 0.71,
        mark: 0.9,
      }}
    />
  ))

// ── actions
const KINDS = [
  { kind: 'launch', name: 'CS2', target: 'cs2.exe' },
  { kind: 'folder', name: 'Clips', target: 'D:\\Videos\\Clips' },
  { kind: 'url', name: 'Twitch', target: 'twitch.tv' },
  { kind: 'shortcut', name: 'Ctrl⇧M', target: 'Ctrl + Shift + M' },
  { kind: 'screenshot', name: 'Capture', target: '' },
  { kind: 'text', name: 'GG WP', target: '“gg wp” + Enter' },
  { kind: 'command', name: 'Restart', target: 'shutdown /r' },
]
for (const k of KINDS)
  add(`launch-${k.kind}`, S('1x1', '2x1', '3x1', '4x1', '2x2'), (t, b) => (
    <LaunchWidget
      t={t}
      box={b}
      w={Math.round(b.width / 90)}
      h={Math.round(b.height / 90)}
      displayName={k.name}
      action={k}
    />
  ))
for (const st of ['pressed', 'unset', 'failed'] as const)
  add(`launch-${st}`, S('1x1', '2x1', '2x2'), (t, b) => (
    <LaunchWidget
      t={t}
      box={b}
      w={Math.round(b.width / 90)}
      h={Math.round(b.height / 90)}
      displayName="CS2"
      action={KINDS[0]}
      state={st}
    />
  ))
add('launch-art', S('1x1', '2x1', '2x2'), (t, b) => (
  <LaunchWidget
    t={t}
    box={b}
    w={Math.round(b.width / 90)}
    h={Math.round(b.height / 90)}
    displayName="CS2"
    action={{ ...KINDS[0], iconData: ART }}
  />
))
const BUTTONS: [string, Parameters<typeof ButtonTile>[0]['data'], string?][] = [
  ['off', { icon: 'mic', primary: 'Mute' }],
  ['crit', { icon: 'mic_off', primary: 'Muted', tone: 'crit' }],
  ['critC', { icon: 'call_end', primary: 'Leave', tone: 'critC' }],
  ['accent', { icon: 'rocket_launch', primary: 'Boost', tone: 'accent' }],
  ['badge', { icon: 'videocam', primary: 'Camera', badge: 'lock' }],
  ['emoji', { primary: '🦆', secondary: 'Quack' }],
  ['image', { primary: 'Pog', imagePad: true }, POG],
  ['pager', { icon: 'headphones', primary: 'Arctis Nova', pager: [0, 3] }],
  ['two', { icon: 'volume_up', tone: 'accent', primary: 'General', secondary: 'Night Crew' }],
  ['tertiary', { icon: 'tag', tone: 'tertiary', primary: 'clips', secondary: 'Night Crew' }],
  ['mono', { icon: 'wifi', tone: 'ok', primary: 'Connected', secondary: 'General · 32 ms', secondaryMono: true }],
  ['highlight', { icon: 'graphic_eq', tone: 'ok', highlight: true, primary: 'Sasha', secondary: 'speaking now' }],
  ['dim', { icon: 'volume_up', primary: 'Join voice', secondary: 'Pick a channel', dim: true }],
  ['text', { primary: '21:41', secondary: 'local time' }],
  ['pc', { icon: 'bolt', tone: 'pc', primary: 'Macro', secondary: 'Run' }],
  ['critGlyph', { icon: 'warning', tone: 'critGlyph', primary: 'Alert' }],
]
for (const [n, data, image] of BUTTONS)
  add(`button-${n}`, S('1x1', '2x1', '3x1', '2x2', '4x2'), (t, b) => (
    <ButtonTile t={t} box={b} data={data} image={image} />
  ))
add('button-name', S('1x1', '2x1'), (t, b) => <ButtonTile t={t} box={b} displayName="My tile" />)

// ── clock, net, feed
add('clock', S('1x1', '2x1', '2x2', '4x1', '4x2', '1x2'), (t, b) => (
  <ClockWidget t={t} box={b} time="21:41" date="Sat, 18 Oct" />
))
add('clock-ampm', S('2x1', '2x2'), (t, b) => <ClockWidget t={t} box={b} time="9:41" ampm="PM" date="Thu 1 Oct" />)
add('clock-analog', S('1x1', '2x2', '3x3'), (t, b) => (
  <ClockWidget t={t} box={b} time="9:41" analog={{ h: 9, m: 41 }} />
))
add('net', S('1x1', '2x1', '2x2', '4x2', '1x2', '4x1'), (t, b) => (
  <NetWidget
    t={t}
    box={b}
    label="Ethernet"
    down={{ value: 48.2, unit: 'MB/s', digits: 1 }}
    up={{ value: 3.4, unit: 'MB/s', digits: 1 }}
    hd={wave(40, 10, 20)}
    hu={wave(4, 1, 20)}
  />
))
const T0 = Date.UTC(2026, 0, 1)
// The feed's clock, pinned: its ages read the same on every run.
const NOW = T0 + 2 * 3_600_000
const FEED = [
  { title: 'Kira in #clips', name: 'Kira', body: '@you that clutch was unreal', at: T0 },
  { title: 'Dmitri sent a DM', name: 'Dmitri', body: 'ready for ranked?', at: T0 },
  { title: 'Sasha in #general', name: 'Sasha', body: '@everyone scrims at 9', at: T0 },
]
add('feed', S('2x1', '2x2', '4x2', '2x4', '4x4'), (t, b) => (
  <Feed t={t} box={b} items={FEED} unread={2} title="Discord" now={NOW} />
))
add('feed-auth', S('2x2', '4x2'), (t, b) => (
  <Feed t={t} box={b} needsAuth authTitle="Enable Discord notifications" now={NOW} />
))
add('feed-empty', S('2x2'), (t, b) => <Feed t={t} box={b} items={[]} title="Discord" now={NOW} />)

// ── voice
add('voice', S('2x2', '4x2', '4x4', '2x1', '4x1'), (t, b) => (
  <VoiceGrid t={t} box={b} channel="General" users={USERS} />
))
add('voice-nine', S('4x2', '2x2'), (t, b) => <VoiceGrid t={t} box={b} channel="General" users={NINE} />)
add('voice-join', S('4x2', '2x2', '1x1'), (t, b) => <VoiceGrid t={t} box={b} joinTarget="General" />)
add('mixer', S('4x3', '4x2', '2x2', '4x4'), (t, b) => <VoiceMixer t={t} box={b} channel="General" users={BOOSTED} />)
add('mic', S('4x1', '2x1', '1x3', '2x2', '1x2', '1x1'), (t, b) => <MicVolume t={t} box={b} volume={100} />)
add('mic-out', S('4x1', '1x3'), (t, b) => <MicVolume t={t} box={b} volume={175} channel="output" />)
add('mic-muted', S('2x1', '2x2'), (t, b) => <MicVolume t={t} box={b} muted />)
add('mic-named', S('2x2', '4x1'), (t, b) => <MicVolume t={t} box={b} volume={64} max={100} name="Spotify" />)
