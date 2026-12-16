/** A deterministic wavy history around `base` — stands in for a live reading's recent window. */
export const wave = (base: number, amp: number, n = 40) =>
  Array.from({ length: n }, (_, i) => base + amp * (Math.sin(i * 0.45) * 0.8 + Math.sin(i * 1.9) * 0.25))

/** One item of the grid demos: where it sits, its footprint, and what the sample tile shows. */
export interface DemoItem {
  key: string
  x: number
  y: number
  w: number
  h: number
  kind: 'stat' | 'bar' | 'chart' | 'gauge' | 'action' | 'tall'
  label: string
  icon: string
  value?: string
  /** Pinned: it can't be dragged, and (with the rule on) a drop that would shift it is refused. */
  locked?: boolean
}
export const DASH: DemoItem[] = [
  { key: 'visits', x: 0, y: 0, w: 2, h: 2, kind: 'stat', label: 'Visitors', icon: 'groups', value: '1 284' },
  { key: 'sales', x: 2, y: 0, w: 2, h: 1, kind: 'bar', label: 'Sales', icon: 'storefront', value: '62%' },
  { key: 'load', x: 2, y: 1, w: 2, h: 1, kind: 'bar', label: 'Load', icon: 'speed', value: '43%' },
  { key: 'trend', x: 0, y: 2, w: 4, h: 2, kind: 'chart', label: 'Trend', icon: 'trending_up', value: '+12%' },
  { key: 'play', x: 0, y: 4, w: 1, h: 1, kind: 'action', label: 'Play', icon: 'play_arrow' },
  { key: 'alerts', x: 1, y: 4, w: 1, h: 1, kind: 'action', label: 'Alerts', icon: 'notifications' },
  { key: 'time', x: 2, y: 4, w: 2, h: 1, kind: 'stat', label: 'Time', icon: 'schedule', value: '21:41', locked: true },
  { key: 'power', x: 0, y: 5, w: 2, h: 2, kind: 'gauge', label: 'Power', icon: 'bolt', value: '71%' },
  { key: 'memory', x: 2, y: 5, w: 1, h: 3, kind: 'tall', label: 'Memory', icon: 'memory', value: '58%' },
  { key: 'disk', x: 3, y: 5, w: 1, h: 3, kind: 'tall', label: 'Disk', icon: 'hard_drive', value: '91%' },
  { key: 'cloud', x: 0, y: 8, w: 2, h: 1, kind: 'bar', label: 'Sync', icon: 'cloud', value: '28%' },
  { key: 'stats', x: 2, y: 8, w: 2, h: 1, kind: 'action', label: 'Insights', icon: 'insights' },
]

/** Which footprints each demo tile may take (drives the resize arrows). */
export const SIZES: Record<DemoItem['kind'], [number, number][]> = {
  stat: [
    [1, 1],
    [2, 1],
    [2, 2],
  ],
  bar: [
    [2, 1],
    [3, 1],
    [4, 1],
    [2, 2],
  ],
  chart: [
    [2, 2],
    [3, 2],
    [4, 2],
    [4, 3],
  ],
  gauge: [
    [2, 2],
    [3, 3],
  ],
  action: [
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 1],
    [2, 2],
  ],
  tall: [
    [1, 2],
    [1, 3],
    [1, 4],
  ],
}
