import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  type ActionTileState,
  BarWidget,
  ButtonTile,
  type ButtonTileData,
  ClockWidget,
  FONT,
  Feed,
  GraphWidget,
  LaunchWidget,
  LyricsWidget,
  MicVolume,
  NowPlayingWidget,
  OffVeil,
  SpeedometerWidget,
  type Theme,
  ValueWidget,
  VerticalBarWidget,
  VoiceGrid,
  VoiceMixer,
} from '@lazarus-ui/native'
import { ART, BOOSTED, FEED, LYRICS, NINE, NP, POG, USERS, wave } from '../data'
import { Block, box, Pane, Section, Spec } from '../kit'
import { WaveLinkDemo } from './WaveLink'
import { WeatherDemo } from './Weather'

const TABS = [
  'Metrics',
  'Actions',
  'Buttons',
  'Voice',
  'Media',
  'Wave Link',
  'Weather',
  'Clock & feed',
  'Disabled',
] as const
type Tab = (typeof TABS)[number]

function Metrics({ t }: { t: Theme }) {
  const temp = (v: number) => ({ label: 'CPU temp', value: v, unit: '°C', warn: 75, crit: 85 })
  return (
    <>
      <Block t={t} title="Value" meta="label · big number · unit — 2×2 adds a sparkline + secondary">
        <Spec t={t} w={1} h={1} label="1×1">
          <ValueWidget t={t} box={box(1, 1)} {...temp(62)} />
        </Spec>
        <Spec t={t} w={2} h={1} label="2×1">
          <ValueWidget t={t} box={box(2, 1)} {...temp(62)} />
        </Spec>
        <Spec t={t} w={1} h={2} label="1×2">
          <ValueWidget t={t} box={box(1, 2)} {...temp(62)} />
        </Spec>
        <Spec t={t} w={2} h={2} label="2×2 · trend">
          <ValueWidget t={t} box={box(2, 2)} {...temp(62)} history={wave(60, 4)} />
        </Spec>
        <Spec t={t} w={2} h={2} label="FPS · 1% low, below target">
          <ValueWidget
            t={t}
            box={box(2, 2)}
            label="FPS"
            value={52}
            unit=""
            history={wave(55, 6)}
            sub={{ label: '1% low', value: 38 }}
            accent={t.warn}
          />
        </Spec>
      </Block>
      <Block t={t} title="Bar" meta="fills --primary → warn → crit; `mark` draws the 90% detent">
        <Spec t={t} w={2} h={1} label="ok · 62">
          <BarWidget t={t} box={box(2, 1)} {...temp(62)} />
        </Spec>
        <Spec t={t} w={2} h={1} label="warn · 78">
          <BarWidget t={t} box={box(2, 1)} {...temp(78)} />
        </Spec>
        <Spec t={t} w={2} h={1} label="crit · 96 (pulses)">
          <BarWidget t={t} box={box(2, 1)} {...temp(96)} label="GPU hotspot" />
        </Spec>
        <Spec t={t} w={2} h={1} label="load · past the mark">
          <BarWidget t={t} box={box(2, 1)} label="GPU load" value={97} unit="%" mark />
        </Spec>
        <Spec t={t} w={2} h={2} label="2×2 · tall bar">
          <BarWidget t={t} box={box(2, 2)} label="GPU load" value={68} unit="%" mark />
        </Spec>
        <Spec t={t} w={2} h={1} label="no reading">
          <BarWidget t={t} box={box(2, 1)} label="CPU temp" value={null} unit="°C" />
        </Spec>
      </Block>
      <Block t={t} title="Vertical bar · gauge" meta="column fills bottom-up · r42 arc">
        <Spec t={t} w={1} h={3} label="VBar 1×3">
          <VerticalBarWidget t={t} box={box(1, 3)} label="RAM" value={58} unit="%" mark />
        </Spec>
        <Spec t={t} w={1} h={4} label="VBar 1×4 · warn">
          <VerticalBarWidget t={t} box={box(1, 4)} label="Temp" value={80} unit="°C" warn={75} crit={85} />
        </Spec>
        <Spec t={t} w={2} h={2} label="Gauge 2×2">
          <SpeedometerWidget t={t} box={box(2, 2)} label="GPU temp" value={71} unit="°C" warn={75} crit={85} />
        </Spec>
        <Spec t={t} w={3} h={3} label="Gauge 3×3 · crit">
          <SpeedometerWidget t={t} box={box(3, 3)} label="CPU temp" value={91} unit="°C" warn={75} crit={85} />
        </Spec>
      </Block>
      <Block t={t} title="Graph" meta="min/max axis labels · avg/max row · optional budget line">
        <Spec t={t} w={2} h={2} label="2×2">
          <GraphWidget
            t={t}
            box={box(2, 2)}
            label="CPU clock"
            value={4.62}
            unit="GHz"
            digits={2}
            history={wave(4.5, 0.2)}
            subLabels={[
              { label: 'avg', value: '4.51' },
              { label: 'max', value: '4.79' },
            ]}
          />
        </Spec>
        <Spec t={t} w={4} h={2} label="4×2 · 16.7 ms budget">
          <GraphWidget
            t={t}
            box={box(4, 2)}
            label="Frametime"
            value={7.1}
            unit="ms"
            digits={1}
            history={wave(8, 4)}
            budgetVal={16.7}
            subLabels={[
              { label: 'avg', value: '7.9' },
              { label: 'max', value: '13.8' },
            ]}
          />
        </Spec>
      </Block>
    </>
  )
}

const KINDS = [
  { kind: 'launch', name: 'CS2', target: 'cs2.exe' },
  { kind: 'folder', name: 'Clips', target: 'D:\\Videos\\Clips' },
  { kind: 'url', name: 'Twitch', target: 'twitch.tv' },
  { kind: 'shortcut', name: 'Ctrl⇧M', target: 'Ctrl + Shift + M' },
  { kind: 'screenshot', name: 'Capture', target: '' },
  { kind: 'text', name: 'GG WP', target: '“gg wp” + Enter' },
  { kind: 'command', name: 'Restart', target: 'shutdown /r' },
]
function Actions({ t }: { t: Theme }) {
  const states: { label: string; w: number; state?: ActionTileState; art?: boolean }[] = [
    { label: 'Idle', w: 1 },
    { label: 'Pressed', w: 1, state: 'pressed' },
    { label: 'Custom icon', w: 1, art: true },
    { label: 'Custom icon · wide', w: 2, art: true },
    { label: 'Not configured', w: 1, state: 'unset' },
    { label: 'Failed', w: 1, state: 'failed' },
  ]
  const cs2 = KINDS[0]
  return (
    <>
      <Block t={t} title="Kinds" meta="per-kind glyph + default name">
        {KINDS.map((k) => (
          <Spec key={k.kind} t={t} w={1} h={1} label={k.kind}>
            <LaunchWidget t={t} box={box(1, 1)} displayName={k.name} action={{ kind: k.kind, target: k.target }} />
          </Spec>
        ))}
      </Block>
      <Block t={t} title="Sizes" meta="1×1 stacks · N×1 glyph beside name (+ target from 3 wide) · 2×2 big">
        {(
          [
            [2, 1],
            [3, 1],
            [4, 1],
            [2, 2],
          ] as const
        ).map(([w, h]) => (
          <Spec key={`${w}${h}`} t={t} w={w} h={h}>
            <LaunchWidget t={t} box={box(w, h)} w={w} h={h} displayName={cs2.name} action={cs2} />
          </Spec>
        ))}
      </Block>
      <Block t={t} title="States">
        {states.map((s) => (
          <Spec key={s.label} t={t} w={s.w} h={1} label={s.label}>
            <LaunchWidget
              t={t}
              box={box(s.w, 1)}
              w={s.w}
              displayName={cs2.name}
              action={s.art ? { ...cs2, iconData: ART } : cs2}
              state={s.state}
            />
          </Spec>
        ))}
      </Block>
    </>
  )
}

const BUTTONS: [string, number, ButtonTileData, string?][] = [
  ['Toggle · off', 1, { icon: 'mic', primary: 'Mute' }],
  ['Toggle · on (crit)', 1, { icon: 'mic_off', primary: 'Muted', tone: 'crit' }],
  ['Destructive (critC)', 1, { icon: 'call_end', primary: 'Leave', tone: 'critC' }],
  ['Accent', 1, { icon: 'rocket_launch', primary: 'Boost', tone: 'accent' }],
  ['Needs permission', 1, { icon: 'videocam', primary: 'Camera', badge: 'lock' }],
  ['Emoji face', 1, { primary: '🦆', secondary: 'Quack' }],
  ['Inset image', 1, { primary: 'Pog', imagePad: true }, POG],
  ['Row · pager', 2, { icon: 'headphones', primary: 'Arctis Nova', pager: [0, 3] }],
  ['Row · accent', 2, { icon: 'volume_up', tone: 'accent', primary: 'General', secondary: 'Lazarus Crew' }],
  ['Row · tertiary', 2, { icon: 'tag', tone: 'tertiary', primary: 'clips', secondary: 'Lazarus Crew' }],
  [
    'Row · status, mono',
    2,
    { icon: 'wifi', tone: 'ok', primary: 'Connected', secondary: 'General · 32 ms', secondaryMono: true },
  ],
  [
    'Row · highlight',
    2,
    { icon: 'graphic_eq', tone: 'ok', highlight: true, primary: 'Sasha', secondary: 'speaking now' },
  ],
  ['Row · unconfigured', 2, { icon: 'volume_up', primary: 'Join voice', secondary: 'Pick a channel', dim: true }],
  ['Text tile', 2, { primary: '21:41', secondary: 'local time' }],
]
function Buttons({ t }: { t: Theme }) {
  return (
    <Block t={t} title="ButtonTile" meta="icon → button (1×1) or icon-chip row (2×1+) · tones · badge · pager · image">
      {BUTTONS.map(([label, w, data, image]) => (
        <Spec key={label} t={t} w={w} h={1} label={label}>
          <ButtonTile t={t} box={box(w, 1)} data={data} image={image} />
        </Spec>
      ))}
    </Block>
  )
}

function Voice({ t }: { t: Theme }) {
  return (
    <>
      <Block t={t} title="VoiceGrid" meta="speaker ring + header · muted badge · tap a face → mixer sheet">
        <Spec t={t} w={4} h={2} label="5 members">
          <VoiceGrid t={t} box={box(4, 2)} channel="General" users={USERS} />
        </Spec>
        <Spec t={t} w={4} h={2} label="9 members · two rows">
          <VoiceGrid t={t} box={box(4, 2)} channel="General" users={NINE} />
        </Spec>
        <Spec t={t} w={4} h={2} label="Not in voice · join">
          <VoiceGrid t={t} box={box(4, 2)} joinTarget="General" />
        </Spec>
      </Block>
      <Block t={t} title="VoiceMixer · MicVolume" meta="per-member faders · own column read-only · 100% detent">
        <Spec t={t} w={4} h={3} label="Mixer">
          <VoiceMixer t={t} box={box(4, 3)} channel="General" users={BOOSTED} />
        </Spec>
        <Spec t={t} w={4} h={1} label="Mic · horizontal">
          <MicVolume t={t} box={box(4, 1)} volume={100} />
        </Spec>
        <Spec t={t} w={4} h={1} label="Output · boosted">
          <MicVolume t={t} box={box(4, 1)} volume={175} channel="output" />
        </Spec>
        <Spec t={t} w={2} h={1} label="Mic · muted">
          <MicVolume t={t} box={box(2, 1)} muted />
        </Spec>
        <Spec t={t} w={1} h={3} label="Vertical">
          <MicVolume t={t} box={box(1, 3)} volume={125} channel="output" />
        </Spec>
      </Block>
    </>
  )
}

function Media({ t }: { t: Theme }) {
  return (
    <>
      <Block t={t} title="NowPlaying" meta="compact · default · full (shuffle, repeat, like) · wave or line progress">
        <Spec t={t} w={4} h={1} label="4×1 · compact">
          <NowPlayingWidget t={t} box={box(4, 1)} {...NP} />
        </Spec>
        <Spec t={t} w={4} h={2} label="4×2">
          <NowPlayingWidget t={t} box={box(4, 2)} {...NP} />
        </Spec>
        <Spec t={t} w={4} h={3} label="4×3 · full">
          <NowPlayingWidget t={t} box={box(4, 3)} {...NP} shuffle repeat="all" liked />
        </Spec>
        <Spec t={t} w={4} h={2} label="Paused · line progress">
          <NowPlayingWidget t={t} box={box(4, 2)} {...NP} playing={false} progress="line" />
        </Spec>
      </Block>
      <Block t={t} title="Lyrics" meta="current line emphasised, fades either side">
        <Spec t={t} w={2} h={2} label="2×2">
          <LyricsWidget t={t} box={box(2, 2)} track={NP.track} artist={NP.artist} lines={LYRICS} idx={2} pos={101} />
        </Spec>
        <Spec t={t} w={4} h={3} label="4×3">
          <LyricsWidget t={t} box={box(4, 3)} track={NP.track} artist={NP.artist} lines={LYRICS} idx={2} pos={101} />
        </Spec>
        <Spec t={t} w={4} h={2} label="No lyrics">
          <LyricsWidget t={t} box={box(4, 2)} track="Low Orbit" artist="Kiln & Glass" lines={[]} idx={0} />
        </Spec>
      </Block>
    </>
  )
}

function ClockFeed({ t }: { t: Theme }) {
  return (
    <>
      <Block t={t} title="Clock" meta="type size per footprint · 12h marker · stacked · date line">
        <Spec t={t} w={1} h={1} label="1×1">
          <ClockWidget t={t} box={box(1, 1)} time="21:41" />
        </Spec>
        <Spec t={t} w={2} h={1} label="2×1 · 12h">
          <ClockWidget t={t} box={box(2, 1)} time="9:41" ampm="PM" />
        </Spec>
        <Spec t={t} w={1} h={2} label="1×2 · stacked">
          <ClockWidget t={t} box={box(1, 2)} time={'21\n41'} />
        </Spec>
        <Spec t={t} w={2} h={2} label="2×2 · date">
          <ClockWidget t={t} box={box(2, 2)} time="21:41" date="Sat, 18 Oct" />
        </Spec>
        <Spec t={t} w={4} h={2} label="4×2">
          <ClockWidget t={t} box={box(4, 2)} time="21:41" date="Saturday, 18 October" />
        </Spec>
      </Block>
      <Block t={t} title="Feed" meta="newest first · N new pill · tap-to-authorize state">
        <Spec t={t} w={4} h={3} label="Items · 3 new">
          <Feed t={t} box={box(4, 3)} items={FEED} unread={3} />
        </Spec>
        <Spec t={t} w={4} h={2} label="Needs authorization">
          <Feed t={t} box={box(4, 2)} needsAuth authTitle="Enable Discord notifications" />
        </Spec>
      </Block>
    </>
  )
}

function Disabled({ t }: { t: Theme }) {
  return (
    <Block t={t} title="OffVeil" meta="wrap any tile: its last face under an 88% --s1 veil · 1×1 reads “Off”">
      <Spec t={t} w={2} h={1} label="Telemetry off">
        <OffVeil t={t} box={box(2, 1)} label="Telemetry off">
          <BarWidget t={t} box={box(2, 1)} label="CPU temp" value={62} unit="°C" warn={75} crit={85} />
        </OffVeil>
      </Spec>
      <Spec t={t} w={2} h={1} label="Plugin disabled">
        <OffVeil t={t} box={box(2, 1)} label="Discord disabled">
          <ButtonTile t={t} box={box(2, 1)} data={{ icon: 'headphones', primary: 'Arctis Nova' }} />
        </OffVeil>
      </Spec>
      <Spec t={t} w={1} h={1} label="1×1">
        <OffVeil t={t} box={box(1, 1)} label="Spotify disabled">
          <ButtonTile t={t} box={box(1, 1)} data={{ icon: 'pause', primary: 'Pause' }} />
        </OffVeil>
      </Spec>
    </Block>
  )
}

/** Every tile, at its sizes and states. Tiles are React Native components — in a DOM app they render through
 * react-native-web (see the Grid section, where the DOM grid hosts them). */
export function TilesSection({ t }: { t: Theme }) {
  const [tab, setTab] = useState<Tab>('Metrics')
  return (
    <Section
      t={t}
      title="Tiles"
      intro="Every tile at real size (74px cells), with explicit props — value, unit, thresholds, data. Tiles are React Native components; a DOM app renders them through react-native-web, as the Grid section's DOM canvas does."
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TABS.map((k) => (
          <Pressable
            key={k}
            onPress={() => setTab(k)}
            style={{
              height: 36,
              paddingHorizontal: 16,
              borderRadius: 18,
              justifyContent: 'center',
              backgroundColor: tab === k ? t.primary : t.s2,
            }}
          >
            <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, color: tab === k ? t.onPrimary : t.on }}>{k}</Text>
          </Pressable>
        ))}
      </View>
      <Pane t={t} label="React Native" pkg="@lazarus-ui/native">
        {tab === 'Metrics' ? <Metrics t={t} /> : null}
        {tab === 'Actions' ? <Actions t={t} /> : null}
        {tab === 'Buttons' ? <Buttons t={t} /> : null}
        {tab === 'Voice' ? <Voice t={t} /> : null}
        {tab === 'Wave Link' ? <WaveLinkDemo t={t} /> : null}
        {tab === 'Weather' ? <WeatherDemo t={t} /> : null}
        {tab === 'Media' ? <Media t={t} /> : null}
        {tab === 'Clock & feed' ? <ClockFeed t={t} /> : null}
        {tab === 'Disabled' ? <Disabled t={t} /> : null}
      </Pane>
    </Section>
  )
}
