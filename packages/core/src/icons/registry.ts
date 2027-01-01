/**
 * The icon registry. Every `icon` prop takes a glyph itself, a 24×24 SVG path, or the name of one:
 *
 * - `<Button icon={iconBolt}>` — a path, from the set (`@unspoken/vessel-ui-core/icons`) or your own. Nothing to register, and
 *   the bundle carries that one icon.
 * - `<Button icon="bolt">` — a name, looked up here and not in the whole set, so that a bundle carries only what an app
 *   registers: `registerIcons({ bolt: iconBolt })`, or `import '@unspoken/vessel-ui/all-icons'` for the whole set (native
 *   always has it).
 *
 * A plain name is the outlined glyph. `<name>_fill` is the filled one, which `<Icon filled>` and a selected tab, segment
 * or icon button draw; without it they draw the plain glyph.
 *
 * The glyphs the components draw by themselves (close, chevrons, check, status icons …) are always available.
 */
import {
  iconAdd,
  iconAddBold,
  iconAddPhotoAlternate,
  iconArrowBack,
  iconArrowDownward,
  iconArrowForward,
  iconArrowUpward,
  iconCalendarMonth,
  iconCancel,
  iconCheck,
  iconCheckBold,
  iconCheckCircle,
  iconChevronLeft,
  iconChevronRight,
  iconClose,
  iconDangerous,
  iconDelete,
  iconDescription,
  iconDownload,
  iconError,
  iconExpandMore,
  iconExtension,
  iconFiberManualRecord,
  iconFolder,
  iconFolderOpen,
  iconInfo,
  iconKeyboard,
  iconLock,
  iconOpenInNew,
  iconPerson,
  iconPowerSettingsNew,
  iconRefresh,
  iconRemove,
  iconRemoveBold,
  iconRotateRight,
  iconSchedule,
  iconSearch,
  iconStop,
  iconUploadFile,
  iconVisibility,
  iconVisibilityOff,
  iconWarning,
} from './paths'
import {
  iconCancelFill,
  iconCheckCircleFill,
  iconDeleteFill,
  iconErrorFill,
  iconFolderFill,
  iconInfoFill,
  iconLockFill,
  iconPersonFill,
  iconWarningFill,
} from './paths-fill'

/** The glyphs components draw on their own (and the fallback) — bundled with `Icon`, about 19 KB (5 KB gzipped). */
export const UI_ICONS: Readonly<Record<string, string>> = {
  add: iconAdd,
  add_bold: iconAddBold,
  add_photo_alternate: iconAddPhotoAlternate,
  arrow_back: iconArrowBack,
  arrow_downward: iconArrowDownward,
  arrow_forward: iconArrowForward,
  arrow_upward: iconArrowUpward,
  calendar_month: iconCalendarMonth,
  cancel: iconCancel,
  cancel_fill: iconCancelFill,
  check: iconCheck,
  check_bold: iconCheckBold,
  check_circle: iconCheckCircle,
  check_circle_fill: iconCheckCircleFill,
  chevron_left: iconChevronLeft,
  chevron_right: iconChevronRight,
  close: iconClose,
  dangerous: iconDangerous,
  delete: iconDelete,
  delete_fill: iconDeleteFill,
  description: iconDescription,
  download: iconDownload,
  error: iconError,
  error_fill: iconErrorFill,
  expand_more: iconExpandMore,
  extension: iconExtension,
  fiber_manual_record: iconFiberManualRecord,
  folder: iconFolder,
  folder_fill: iconFolderFill,
  folder_open: iconFolderOpen,
  info: iconInfo,
  info_fill: iconInfoFill,
  keyboard: iconKeyboard,
  lock: iconLock,
  lock_fill: iconLockFill,
  open_in_new: iconOpenInNew,
  person: iconPerson,
  person_fill: iconPersonFill,
  power_settings_new: iconPowerSettingsNew,
  refresh: iconRefresh,
  remove: iconRemove,
  remove_bold: iconRemoveBold,
  rotate_right: iconRotateRight,
  schedule: iconSchedule,
  search: iconSearch,
  stop: iconStop,
  upload_file: iconUploadFile,
  visibility: iconVisibility,
  visibility_off: iconVisibilityOff,
  warning: iconWarning,
  warning_fill: iconWarningFill,
}

/** Endings of the other forms of a glyph: filled, and bold for the marks in small boxes. */
const FORMS = ['_fill', '_bold']

const registry = new Map<string, string>()
const warned = new Set<string>()

/** An SVG path rather than a name: it opens with a move to a point ("M12 2…", "m-5.5,3…"). */
const isPath = (icon: string): boolean => /^\s*[Mm]\s*[-+]?[\d.]+\s*[\s,.+-]/.test(icon)

/** `arrow-back` and `arrow_back` name the same icon. */
export const normalizeIconName = (name: string): string => name.replace(/-/g, '_')

/** Make icons drawable by name: `registerIcons({ bolt: iconBolt, logo: 'M12 2 …' })`. Later calls win per name. */
export function registerIcons(icons: Readonly<Record<string, string>>): void {
  const given = Object.entries(icons).map(([name, d]) => [normalizeIconName(name), d] as const)
  // Another glyph under a name takes the old one's other forms with it, or a selected tab would show the old glyph.
  // All of them first: `{ home_fill, home }` brings its own filled form, whatever the order.
  for (const [key, d] of given) {
    if (registry.has(key) && registry.get(key) !== d) for (const form of FORMS) registry.delete(key + form)
  }
  for (const [key, d] of given) registry.set(key, d)
}

/**
 * The SVG path for a name — a registered icon or a built-in UI glyph — or `undefined`; a path is itself. `filled`
 * takes the name's filled glyph; a form the icon doesn't have (`close_fill`) is its plain glyph. `builtIn` is the set
 * behind the registry (native keeps every icon there).
 */
export function iconPath(name: string, filled = false, builtIn = UI_ICONS): string | undefined {
  if (isPath(name)) return name
  const asked = normalizeIconName(name)
  const plain = FORMS.reduce((n, form) => (n.endsWith(form) ? n.slice(0, -form.length) : n), asked)
  const key = filled && plain === asked ? `${asked}_fill` : asked
  // By own names only: `constructor` is no icon.
  const drawn = (n: string) => (Object.hasOwn(builtIn, n) ? builtIn[n] : undefined)
  const own = registry.get(plain)
  // your own `home` has no filled form in our set: draw yours, not ours
  if (own !== undefined && own !== drawn(plain)) return registry.get(key) ?? own
  return registry.get(key) ?? drawn(key) ?? drawn(plain)
}

/** The path to draw for a name: unknown names warn once (with how to register them) and draw the fallback glyph. */
export function resolveIcon(name: string, filled = false): string {
  const d = iconPath(name, filled)
  if (d !== undefined) return d
  if (!warned.has(name)) {
    warned.add(name)
    console.warn(
      `[vessel-ui] Icon "${name}" is not registered. Pass the icon itself (import it from '@unspoken/vessel-ui-core/icons'), ` +
        `call registerIcons({ ${normalizeIconName(name)}: … }), or import '@unspoken/vessel-ui/all-icons' for the whole set. ` +
        `With React Server Components, do either of the last two in a 'use client' component around the app.`,
    )
  }
  return UI_ICONS.extension as string
}
