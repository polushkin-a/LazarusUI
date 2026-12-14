import {
  BarWidget,
  GraphWidget,
  MetricTile,
  SpeedometerWidget,
  ValueWidget,
  VerticalBarWidget,
} from '@lazarus-ui/tiles'
import { FRAMETIME } from '@lazarus-ui/tiles/samples'
import { bool, type Entry, type Field, list, n, num, on, opt, pick, series, str, text, type Values } from '../schema'

// Metrics: a reading drawn as a number, a bar, a column, a graph or a gauge. Every word here is demo data.

const reading = (label: string, value: number, unit: string, max = 200, step = 1): Field[] => [
  text('label', 'Label', label),
  num('value', 'Value', value, 0, max, step),
  bool('noReading', 'No reading', false),
  text('unit', 'Unit', unit),
]
const alerts = (warn: number, crit: number, max = 200): Field[] => [
  bool('alerts', 'Alerts', true),
  num('warn', 'Warn at', warn, 0, max, 1, 'alerts'),
  num('crit', 'Critical at', crit, 0, max, 1, 'alerts'),
]
const value = (v: Values) => (on(v, 'noReading') ? null : n(v, 'value'))
const thresholds = (v: Values) => (on(v, 'alerts') ? { warn: n(v, 'warn'), crit: n(v, 'crit') } : {})
const hist = (v: Values) => series(n(v, 'points'), n(v, 'value'), n(v, 'swing'))
const history = (points = 40, swing = 4): Field[] => [
  bool('history', 'History', true),
  num('points', 'Points', points, 2, 120, 1, 'history'),
  num('swing', 'Swing', swing, 0, 50, 0.5, 'history'),
]

const barFields = (label: string, unit: string, val: number): Field[] => [
  ...reading(label, val, unit),
  num('max', 'Max', 100, 1, 1000),
  num('min', 'Min', 0, 0, 999),
  pick('mark', 'Detent', ['off', '90%', 'at value']),
  num('markAt', 'Detent at', 80, 0, 1000, 1),
  ...alerts(75, 90),
]
const barProps = (v: Values) => ({
  label: str(v, 'label'),
  value: value(v),
  unit: str(v, 'unit'),
  max: n(v, 'max'),
  min: n(v, 'min'),
  mark: str(v, 'mark') === '90%' ? true : str(v, 'mark') === 'at value' ? n(v, 'markAt') : undefined,
  ...thresholds(v),
})

export const METRICS: Entry[] = [
  {
    id: 'value',
    name: 'Value',
    group: 'Metrics',
    icon: 'tag',
    size: [2, 2],
    fields: [
      ...reading('CPU temp', 62, '°C'),
      num('digits', 'Digits', 0, 0, 3),
      ...alerts(75, 85),
      ...history(),
      pick('sub', 'Second row', ['history max', 'custom', 'none']),
      text('subLabel', 'Second row label', '1% low'),
      text('subValue', 'Second row value', '38'),
      bool('accent', 'Own accent colour', false),
    ],
    render: ({ t, box, cell, v }) => (
      <ValueWidget
        t={t}
        box={box}
        cell={cell}
        label={str(v, 'label')}
        value={value(v)}
        unit={str(v, 'unit')}
        digits={n(v, 'digits')}
        history={on(v, 'history') ? hist(v) : undefined}
        sub={
          str(v, 'sub') === 'none'
            ? null
            : str(v, 'sub') === 'custom'
              ? { label: str(v, 'subLabel'), value: str(v, 'subValue') }
              : undefined
        }
        accent={on(v, 'accent') ? t.warn : undefined}
        {...thresholds(v)}
      />
    ),
  },
  {
    id: 'bar',
    name: 'Bar',
    group: 'Metrics',
    icon: 'insights',
    size: [2, 1],
    fields: barFields('GPU load', '%', 68),
    render: ({ t, box, cell, v }) => <BarWidget t={t} box={box} cell={cell} {...barProps(v)} />,
  },
  {
    id: 'vbar',
    name: 'Vertical bar',
    group: 'Metrics',
    icon: 'swap_vert',
    size: [1, 3],
    fields: barFields('RAM', '%', 58),
    render: ({ t, box, cell, v }) => <VerticalBarWidget t={t} box={box} cell={cell} {...barProps(v)} />,
  },
  {
    id: 'graph',
    name: 'Graph',
    group: 'Metrics',
    icon: 'monitoring',
    size: [4, 2],
    fields: [
      ...reading('Frametime', 7.1, 'ms', 200, 0.1),
      num('digits', 'Digits', 1, 0, 3),
      pick('chart', 'Chart', ['line', 'area']),
      num('points', 'Points', 40, 2, 120),
      num('swing', 'Swing', 4, 0, 50, 0.5),
      bool('budget', 'Budget line', true),
      num('budgetVal', 'Budget', 16.7, 0, 200, 0.1, 'budget'),
      bool('fixed', 'Fixed axis', false),
      num('top', 'Axis top', 24, 1, 1000, 1, 'fixed'),
      bool('subs', 'Footer row', true),
      text('subText', 'Footer (label=value, …)', 'avg=7.9, max=13.8', 'subs'),
    ],
    render: ({ t, box, cell, v }) => (
      <GraphWidget
        t={t}
        box={box}
        cell={cell}
        label={str(v, 'label')}
        value={value(v)}
        unit={str(v, 'unit')}
        digits={n(v, 'digits')}
        chartType={str(v, 'chart') as 'line' | 'area'}
        history={hist(v)}
        budgetVal={on(v, 'budget') ? n(v, 'budgetVal') : undefined}
        range={on(v, 'fixed') ? [0, n(v, 'top')] : undefined}
        subLabels={
          on(v, 'subs')
            ? list(v, 'subText').map((p) => {
                const [label, val = ''] = p.split('=')
                return { label: label.trim(), value: val.trim() }
              })
            : undefined
        }
      />
    ),
  },
  {
    id: 'gauge',
    name: 'Gauge',
    group: 'Metrics',
    icon: 'speed',
    size: [2, 2],
    fields: [
      ...reading('GPU temp', 71, '°C'),
      num('min', 'Min', 0, 0, 999),
      num('max', 'Max', 100, 1, 1000),
      ...alerts(75, 85),
      bool('ownColour', 'Own value colour', false),
    ],
    render: ({ t, box, cell, v }) => (
      <SpeedometerWidget
        t={t}
        box={box}
        cell={cell}
        label={str(v, 'label')}
        value={value(v)}
        unit={str(v, 'unit')}
        min={n(v, 'min')}
        max={n(v, 'max')}
        textColor={on(v, 'ownColour') ? t.tertiary : undefined}
        {...thresholds(v)}
      />
    ),
  },
  {
    id: 'metric',
    name: 'Metric (kind)',
    group: 'Metrics',
    icon: 'bolt',
    size: [2, 1],
    fields: [
      pick('viz', 'View', ['value', 'graph', 'bar', 'speedo']),
      text('label', 'Label', FRAMETIME.label),
      text('val', 'Value text', FRAMETIME.val),
      text('unit', 'Unit', FRAMETIME.u),
      text('sub', 'Second label', FRAMETIME.sub ?? ''),
      text('sv', 'Second value', FRAMETIME.sv ?? ''),
      num('fill', 'Fill %', 70, 0, 100),
      bool('history', 'History', true),
      num('points', 'Points', 14, 2, 60, 1, 'history'),
      bool('alert', 'Alert', false),
    ],
    render: ({ t, box, cell, v }) => (
      <MetricTile
        t={t}
        box={box}
        cell={cell}
        viz={str(v, 'viz') as 'value'}
        alert={on(v, 'alert')}
        data={{
          label: str(v, 'label'),
          val: str(v, 'val'),
          u: str(v, 'unit'),
          sub: opt(v, 'sub'),
          sv: opt(v, 'sv'),
          f: n(v, 'fill') / 100,
          hist: on(v, 'history') ? series(n(v, 'points'), 0.5, 0.2) : undefined,
        }}
      />
    ),
  },
]
