import { type ActionTileState, ButtonTile, type ButtonTone, LaunchWidget } from '@lazarus-ui/tiles'
import { ART, POG } from '../../data'
import { bool, type Entry, n, num, on, opt, pick, str, text } from '../schema'

// Actions: a launcher (app, folder, link, keys, text, command…) and the generic button tile. Demo data only.

const KINDS = [
  'launch',
  'folder',
  'file',
  'url',
  'shortcut',
  'screenshot',
  'text',
  'command',
  'sound',
  'multi',
] as const
const STATES = ['idle', 'pressed', 'unset', 'failed'] as const
const TONES = ['none', 'crit', 'critC', 'critGlyph', 'ok', 'accent', 'tertiary', 'pc'] as const

export const ACTIONS: Entry[] = [
  {
    id: 'launch',
    name: 'Action',
    group: 'Actions',
    icon: 'rocket_launch',
    size: [1, 1],
    fields: [
      pick('kind', 'Kind', KINDS),
      text('name', 'Name (empty: the kind’s)', 'CS2'),
      text('target', 'Target', 'cs2.exe'),
      bool('withheld', 'Target withheld', false),
      pick('state', 'State', STATES),
      pick('face', 'Face', ['kind glyph', 'custom glyph', 'image']),
      text('glyph', 'Glyph', 'sports_esports'),
      bool('iconOnly', 'Icon only', false),
      bool('colour', 'Own glyph colour', false),
    ],
    render: ({ t, box, cell, w, h, v }) => (
      <LaunchWidget
        t={t}
        box={box}
        cell={cell}
        w={w}
        h={h}
        displayName={opt(v, 'name')}
        color={on(v, 'colour') ? t.tertiary : undefined}
        state={str(v, 'state') === 'idle' ? undefined : (str(v, 'state') as ActionTileState)}
        action={{
          kind: str(v, 'kind'),
          target: opt(v, 'target'),
          set: on(v, 'withheld') || undefined,
          icon: str(v, 'face') === 'custom glyph' ? str(v, 'glyph') : undefined,
          iconData: str(v, 'face') === 'image' ? ART : undefined,
          iconOnly: on(v, 'iconOnly') || undefined,
        }}
      />
    ),
  },
  {
    id: 'button',
    name: 'Button',
    group: 'Actions',
    icon: 'touch_app',
    size: [2, 1],
    fields: [
      text('primary', 'Main line', 'General'),
      text('secondary', 'Second line', 'Night Crew'),
      num('fontSize', 'Main line size (0: auto)', 0, 0, 64),
      text('icon', 'Glyph', 'volume_up'),
      pick('tone', 'Tone', TONES, 'accent'),
      pick('image', 'Image', ['none', 'full-bleed', 'inset']),
      bool('lock', 'Needs permission', false),
      bool('dim', 'Unconfigured', false),
      bool('highlight', 'Tone on main line', false),
      bool('mono', 'Mono second line', false),
      bool('pager', 'Pager', false),
      num('page', 'Page', 0, 0, 9, 1, 'pager'),
      num('pages', 'Pages', 3, 1, 10, 1, 'pager'),
    ],
    render: ({ t, box, cell, v }) => (
      <ButtonTile
        t={t}
        box={box}
        cell={cell}
        image={str(v, 'image') === 'none' ? undefined : POG}
        data={{
          primary: opt(v, 'primary'),
          secondary: opt(v, 'secondary'),
          fontSize: n(v, 'fontSize') || undefined,
          icon: opt(v, 'icon'),
          tone: str(v, 'tone') === 'none' ? undefined : (str(v, 'tone') as ButtonTone),
          imagePad: str(v, 'image') === 'inset' || undefined,
          badge: on(v, 'lock') ? 'lock' : undefined,
          dim: on(v, 'dim') || undefined,
          highlight: on(v, 'highlight') || undefined,
          secondaryMono: on(v, 'mono') || undefined,
          pager: on(v, 'pager') ? [Math.min(n(v, 'page'), n(v, 'pages') - 1), n(v, 'pages')] : undefined,
        }}
      />
    ),
  },
]
