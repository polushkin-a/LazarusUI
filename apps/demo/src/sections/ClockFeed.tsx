import type { Theme } from '@lazarus-ui/native'
import { BarWidget, ButtonTile, ClockWidget, Feed, OffVeil } from '@lazarus-ui/tiles'
import { FEED } from '../data'
import { Block, box, Spec } from '../kit'

// The Tiles section's "Clock & feed" and "Disabled" tabs.

export function ClockFeed({ t }: { t: Theme }) {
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

export function Disabled({ t }: { t: Theme }) {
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
