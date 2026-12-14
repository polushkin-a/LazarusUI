import type { Theme } from '@lazarus-ui/native'
import {
  BarWidget,
  ButtonTile,
  ClockWidget,
  GraphWidget,
  LaunchWidget,
  SpeedometerWidget,
  ValueWidget,
  VerticalBarWidget,
} from '@lazarus-ui/tiles'
import { type DemoItem, wave } from './data'

/** Draws one dashboard item of the grid demos — the same tiles on both grids (DOM renders them through
 * react-native-web). */
export function DemoTile({ t, item, width, height }: { t: Theme; item: DemoItem; width: number; height: number }) {
  const b = { width, height }
  switch (item.kind) {
    case 'fps':
      return (
        <ValueWidget
          t={t}
          box={b}
          label="FPS"
          value={144}
          unit=""
          history={wave(140, 8)}
          sub={{ label: '1% low', value: 97 }}
        />
      )
    case 'temp':
      return <BarWidget t={t} box={b} label={item.label} value={62} unit="°C" warn={75} crit={85} />
    case 'load':
      return <BarWidget t={t} box={b} label={item.label} value={item.key === 'gpu' ? 97 : 43} unit="%" mark />
    case 'graph':
      return (
        <GraphWidget
          t={t}
          box={b}
          label={item.label}
          value={7.1}
          unit="ms"
          digits={1}
          history={wave(7, 2.5)}
          budgetVal={16.7}
          subLabels={[
            { label: 'avg', value: '6.9' },
            { label: 'max', value: '11.3' },
          ]}
        />
      )
    case 'gauge':
      return <SpeedometerWidget t={t} box={b} label={item.label} value={71} unit="°C" warn={75} crit={85} />
    case 'vbar':
      return <VerticalBarWidget t={t} box={b} label={item.label} value={item.key === 'ram' ? 58 : 91} unit="%" mark />
    case 'launch':
      return (
        <LaunchWidget
          t={t}
          box={b}
          w={Math.round(width / 90)}
          h={Math.round(height / 90)}
          displayName={item.label}
          action={{ kind: 'launch', target: `${item.label.toLowerCase()}.exe` }}
        />
      )
    case 'mute':
      return <ButtonTile t={t} box={b} data={{ icon: 'mic_off', primary: 'Muted', tone: 'crit' }} />
    case 'clock':
      return <ClockWidget t={t} box={b} time="21:41" date="Sat, 18 Oct" />
  }
}
