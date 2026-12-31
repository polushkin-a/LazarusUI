// Every word the components write themselves, in English. An app gives its own language once, to the provider
// (`<VesselProvider labels={…}>`), and other words for one component to its `labels` prop.

export const LABELS = {
  alert: { close: 'Dismiss' },
  avatar: { online: 'Online', away: 'Away', busy: 'Busy', offline: 'Offline' },
  /** `more`: the accessible name of the "+3". */
  avatarGroup: { more: (n: number) => `${n} more` },
  breadcrumbs: { nav: 'Breadcrumb', back: 'Back' },
  /** `today` follows the date of the present day for a screen reader (native; a browser says it itself). */
  calendar: { previous: 'Previous month', next: 'Next month', today: 'today' },
  /** `remove` gets the chip's label, or nothing when that is not text. */
  chip: { remove: (name?: string) => (name ? `Remove ${name}` : 'Remove') },
  /** `empty` is also the error of a required field whose text is no option. */
  combobox: { empty: 'No matches', loading: 'Loading…', clear: 'Clear', open: 'Show options' },
  /** `format` and `range` are the errors of a typed date. `pattern` gets the order of the locale, like `dd.mm.yyyy`. */
  datePicker: {
    open: 'Choose a date',
    format: 'Not a date',
    range: 'This date is not available',
    pattern: (order: string) => order,
  },
  /** Besides those of `datePicker`: the names of the two fields, and the errors of ends that don't go together. */
  dateRangePicker: {
    open: 'Choose dates',
    from: 'First day',
    to: 'Last day',
    format: 'Not a date',
    range: 'This date is not available',
    order: 'The last day is before the first',
    blocked: 'Some days in between are not available',
    pattern: (order: string) => order,
  },
  dialog: { cancel: 'Cancel', confirm: 'OK' },
  drawer: { close: 'Close' },
  dropArea: { title: 'Drop files here', over: 'Release to drop', browse: 'or browse' },
  /**
   * The grid, its tiles and what stands on them. On the web a held tile speaks (`pickedUp` … `tileLocked`); on a phone
   * a tile has screen-reader actions (`moveLeft` … `doubleTap`).
   */
  grid: {
    /** The accessible name of the whole grid. */
    name: 'Tiles',
    /** What a screen reader calls a tile, after its name. */
    kind: 'tile',
    /** A tile's name; the size reads like `2×1`. */
    tile: (key: string, size: string) => `${key}, ${size}`,
    /** A page dot. */
    page: (n: number) => `Page ${n}`,
    remove: 'Remove tile',
    rotate: 'Rotate tile',
    locked: 'Locked',
    undo: 'Undo',
    /** The halves of a resize arrow. */
    grow: 'Grow one cell',
    shrink: 'Shrink one cell',
    /** The landing ghost of a drag that won't land. */
    noRoom: 'No room',
    noRoomToRotate: 'No room to rotate',
    /** The resize ghost of a size the tile doesn't come in. */
    notSupported: (size: string) => `${size} not supported`,
    /** Where a tile is: 1-based column, row and page. */
    at: (col: number, row: number, page: number) => `Column ${col}, row ${row}, page ${page}`,
    /** How to operate a tile with the keyboard, read after its name. */
    instructions:
      'Enter selects. Space picks it up; arrows move it, Page Up and Page Down change page, Space drops, Escape ' +
      'cancels. Shift with arrows resizes, R rotates, Delete removes.',
    pickedUp: (tile: string) => `${tile} picked up.`,
    dropped: (tile: string) => `${tile} dropped.`,
    cancelled: 'Move cancelled.',
    resized: (tile: string, size: string) => `${tile} is now ${size}.`,
    noRoomHere: 'No room here.',
    tileLocked: (tile: string) => `${tile} is locked.`,
    moveLeft: 'Move left',
    moveRight: 'Move right',
    moveUp: 'Move up',
    moveDown: 'Move down',
    nextPage: 'Move to next page',
    previousPage: 'Move to previous page',
    wider: 'Make wider',
    narrower: 'Make narrower',
    taller: 'Make taller',
    shorter: 'Make shorter',
    longPress: 'Long press',
    doubleTap: 'Double tap',
  },
  iconGrid: { upload: 'Custom image or emoji' },
  /** Read after the text of an `external` link: `newTab` on the web, `browser` on a phone. */
  link: { newTab: '(opens in a new tab)', browser: '(opens in the browser)' },
  /** The accessible names of Loader and WaveProgress, and of Progress. */
  loader: { name: 'Loading' },
  progress: { name: 'Progress' },
  /** `back` leads out of a submenu on a phone, where it takes the menu's place. */
  menu: { back: 'Back' },
  /** The accessible name of a ContextMenu's menu. */
  contextMenu: { name: 'Actions' },
  /** `count` stands in the header row. */
  multiSelect: { all: 'Select all', count: (on: number, of: number) => `${on} / ${of}` },
  /** `format`: the error of a required field whose text is no number. */
  numberField: { decrease: 'Decrease', increase: 'Increase', format: 'Not a number' },
  /** `page` names a card and is its tooltip; `number` is what stands on it. `moveBack` and `moveForward` are the
   * screen-reader actions of a card on a phone. */
  pageStrip: {
    page: (n: number) => `Page ${n}`,
    number: (n: number) => String(n),
    add: 'Add page',
    moveBack: 'Move back',
    moveForward: 'Move forward',
  },
  pagination: {
    nav: 'Pages',
    previous: 'Previous page',
    next: 'Next page',
    page: (n: number) => `Page ${n}`,
  },
  pathField: { placeholder: 'Choose a folder', browse: 'Browse', drop: 'Drop it here' },
  /** `from` and `to` follow the dates of the ends for a screen reader; `pickEnd` is said once one is picked. */
  rangeCalendar: { from: 'first day', to: 'last day', pickEnd: 'Now choose the other day' },
  rangeSlider: { min: 'Minimum', max: 'Maximum' },
  scrollableTabs: { scrollBack: 'Scroll back', scrollForward: 'Scroll forward' },
  searchBar: { placeholder: 'Search', clear: 'Clear' },
  secretField: { edit: 'Edit', remove: 'Remove', show: 'Show', hide: 'Hide' },
  select: { search: 'Search…', empty: 'No matches', browse: 'Browse' },
  shortcutRecorder: {
    /** Empty pad. */
    idle: 'Click, then press keys',
    /** The call to action in an empty pad. */
    record: 'Record',
    /** Armed, nothing held yet. */
    listening: 'Listening… press a combo',
    /** Armed with modifiers held. */
    pressKey: '+ press a key…',
    cancel: 'Cancel',
    rerecord: 'Re-record',
    clear: 'Clear',
    /** The Meta key's name in a combo. Left out, it goes by the platform: `Cmd` (Apple), `Win` (Windows), `Meta`. */
    meta: undefined as string | undefined,
  },
  /** The accessible name of a Slider without a label. */
  slider: { name: 'Value' },
  stepper: { name: 'Value', decrease: 'Decrease', increase: 'Increase' },
  /** `range` stands by the pages; `ascending` and `descending` are said of a sorted column. */
  table: {
    selectAll: 'Select all',
    selectRow: (name: string) => `Select ${name}`,
    ascending: 'ascending',
    descending: 'descending',
    loading: 'Loading…',
    empty: 'Nothing to show',
    range: (from: number, to: number, total: number) => `${from}–${to} of ${total}`,
  },
  /** As those of `datePicker`; `pattern` gets the way of the locale, like `hh:mm`. */
  timePicker: {
    open: 'Choose a time',
    format: 'Not a time',
    range: 'This time is not available',
    pattern: (way: string) => way,
  },
  toast: { close: 'Dismiss' },
  toastRegion: { name: 'Notifications' },
  /** `warn` stands under a `warn` row; `count` is read after a header's name. */
  treeSelect: {
    warn: 'Needs attention',
    selectAll: 'Select all',
    count: (ticked: number, total: number) => `${ticked} of ${total}`,
  },
  fader: { readOnly: 'read-only' },
}

/** The words of every component, by its name in camel case. */
export type Labels = typeof LABELS
/** A component's own words, as its `labels` prop takes them: all optional. */
export type LabelsOf<K extends keyof Labels> = Partial<Labels[K]>
/** An app's own words, as the provider takes them: any component, any of its words. */
export type AppLabels = { [K in keyof Labels]?: LabelsOf<K> }

/** The words of one component: each from the last layer that has it, else in English. */
export function labelsFor<K extends keyof Labels>(name: K, ...layers: (LabelsOf<K> | undefined)[]): Labels[K] {
  return Object.assign({ ...LABELS[name] }, ...layers.map(given)) as Labels[K]
}

/** A word given as `undefined` is not given. */
const given = (words: object | undefined) =>
  Object.fromEntries(Object.entries(words ?? {}).filter(([, v]) => v !== undefined))

/** The words of a provider inside another one: its own over those above it. */
export function mergeLabels(above: AppLabels, own: AppLabels | undefined): AppLabels {
  if (!own) return above
  const out: Record<string, object | undefined> = { ...above }
  for (const [name, words] of Object.entries(own)) out[name] = { ...out[name], ...given(words) }
  return out as AppLabels
}
