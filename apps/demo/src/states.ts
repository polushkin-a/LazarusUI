/** The 15 interaction / edit states every tile can be in, the same on both renderers. */
export interface StateSpec {
  id: string
  name: string
  desc: string
  spec: string
  /** Extra room under the stage for chrome hanging below the tile (tall ghost, Undo bar). */
  below?: number
  /** Ghost / drag cells reserve 290px for the chrome reaching right of the tile. */
  wide?: boolean
}

export const STATES: StateSpec[] = [
  { id: 'rest', name: 'Rest', desc: 'Default on the dashboard.', spec: 'bg --vsl-s1 · r 24' },
  { id: 'hover', name: 'Hover · pointer', desc: 'Pointer over a tile (DOM grid).', spec: 'bg --vsl-s2 · 150ms fx' },
  {
    id: 'pressed',
    name: 'Pressed',
    desc: 'Finger or click down. Springs back on release.',
    spec: 'scale .95 · 6% --vsl-on veil',
  },
  { id: 'focus', name: 'Focus · keyboard', desc: 'Tab focus.', spec: 'ring 3px --vsl-tertiary, offset 3' },
  {
    id: 'alert',
    name: 'Alert',
    desc: 'Value over its limit. Pulses as well as turning red.',
    spec: 'bg --vsl-crit-c · ring pulse 1.2s',
  },
  { id: 'disabled', name: 'Disabled', desc: 'Its data source is off or unavailable.', spec: 'overlay --vsl-s1 .88' },
  {
    id: 'edit',
    name: 'Edit · idle',
    desc: 'Edit mode. Tiles wiggle and show a remove button.',
    spec: '✕ 28 · wiggle ±.6° .32s',
  },
  { id: 'editHot', name: 'Edit · hover ✕', desc: 'Remove button turns red on hover.', spec: '✕ bg --vsl-crit' },
  {
    id: 'selected',
    name: 'Selected',
    desc: 'Tap to select. Pads appear on every edge.',
    spec: 'ring 3px --vsl-primary · pads 36×14',
  },
  {
    id: 'arrows',
    name: 'Pad hover · arrows',
    desc: 'Hover (DOM) or tap (native) a pad to show its arrows. Missing arrows mean no allowed size.',
    spec: 'arrow 24 · hit 44',
  },
  {
    id: 'resizeOk',
    name: 'Resizing · valid',
    desc: 'Pointing at the grow arrow. The ghost shows the new size.',
    spec: 'ghost --vsl-ok-c · ring --vsl-ok',
    wide: true,
  },
  {
    id: 'resizeNo',
    name: 'Resizing · not allowed',
    desc: 'Size the tile does not support, or a neighbour is in the way.',
    spec: 'ghost --vsl-crit-c · ring --vsl-crit',
    below: 96,
    wide: true,
  },
  {
    id: 'dragOk',
    name: 'Dragging · valid drop',
    desc: 'Tile lifts and follows the pointer; the ghost marks the target cell.',
    spec: 'scale 1.04 · shadow 0 18 40 /.35 · ghost --vsl-ok',
    wide: true,
  },
  {
    id: 'dragNo',
    name: 'Dragging · occupied',
    desc: 'Drop target overlaps another tile. Releasing snaps back.',
    spec: 'ghost --vsl-crit-c',
    wide: true,
  },
  {
    id: 'removed',
    name: 'Removed · Undo',
    desc: 'Tile fades out and an Undo bar stays for 5 s.',
    spec: 'scale .82 · opacity .25 → UndoBar 5000ms',
    below: 80,
  },
]

/** The wrapper transform / opacity / shadow per state (identical numbers on both renderers). */
export const WRAP: Record<
  string,
  { scale?: number; rotate?: number; tx?: number; ty?: number; opacity?: number; lift?: boolean }
> = {
  pressed: { scale: 0.95 },
  edit: { rotate: -0.6 },
  dragOk: { tx: 64, ty: -14, scale: 1.04, rotate: 1, lift: true },
  dragNo: { tx: 64, ty: -14, scale: 1.04, opacity: 0.92, lift: true },
  removed: { scale: 0.82, opacity: 0.25 },
}
