/**
 * The icon registry. Components draw icons by name (`<Button icon="bolt">`); the name is looked up here, not in the
 * whole set, so a bundle carries only the icons an app registers:
 *
 * - `import … from '@vessel-ui/web'` (the root entry) registers the whole set — nothing to do.
 * - Per-component imports (`@vessel-ui/web/buttons`) register what they draw: `registerIcons({ bolt: iconBolt })`,
 *   or `import '@vessel-ui/web/all-icons'` for the whole set.
 * - Your own glyphs work the same way: `registerIcons({ logo: 'M12 2 …' })` — any 24×24 SVG path.
 *
 * The glyphs the components draw by themselves (close, chevrons, check, status icons …) are always available.
 */
import {
  iconAdd,
  iconAddPhotoAlternate,
  iconArrowBack,
  iconArrowDownward,
  iconArrowForward,
  iconArrowUpward,
  iconCalendarMonth,
  iconCancel,
  iconCheck,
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
  iconRotateRight,
  iconSearch,
  iconStop,
  iconUploadFile,
  iconVisibility,
  iconVisibilityOff,
  iconWarning,
} from './paths'

/** The glyphs components draw on their own (and the fallback) — bundled with `Icon`, about 5 KB. */
export const UI_ICONS: Readonly<Record<string, string>> = {
  add: iconAdd,
  add_photo_alternate: iconAddPhotoAlternate,
  arrow_back: iconArrowBack,
  arrow_downward: iconArrowDownward,
  arrow_forward: iconArrowForward,
  arrow_upward: iconArrowUpward,
  calendar_month: iconCalendarMonth,
  cancel: iconCancel,
  check: iconCheck,
  check_circle: iconCheckCircle,
  chevron_left: iconChevronLeft,
  chevron_right: iconChevronRight,
  close: iconClose,
  dangerous: iconDangerous,
  delete: iconDelete,
  description: iconDescription,
  download: iconDownload,
  error: iconError,
  expand_more: iconExpandMore,
  extension: iconExtension,
  fiber_manual_record: iconFiberManualRecord,
  folder: iconFolder,
  folder_open: iconFolderOpen,
  info: iconInfo,
  keyboard: iconKeyboard,
  lock: iconLock,
  open_in_new: iconOpenInNew,
  person: iconPerson,
  power_settings_new: iconPowerSettingsNew,
  refresh: iconRefresh,
  remove: iconRemove,
  rotate_right: iconRotateRight,
  search: iconSearch,
  stop: iconStop,
  upload_file: iconUploadFile,
  visibility: iconVisibility,
  visibility_off: iconVisibilityOff,
  warning: iconWarning,
}

const registry = new Map<string, string>()
const warned = new Set<string>()

/** `arrow-back` and `arrow_back` name the same icon. */
export const normalizeIconName = (name: string): string => name.replace(/-/g, '_')

/** Make icons drawable by name: `registerIcons({ bolt: iconBolt, logo: 'M12 2 …' })`. Later calls win per name. */
export function registerIcons(icons: Readonly<Record<string, string>>): void {
  for (const [name, d] of Object.entries(icons)) registry.set(normalizeIconName(name), d)
}

/** The SVG path for a name — a registered icon or a built-in UI glyph — or `undefined`. */
export function iconPath(name: string): string | undefined {
  const key = normalizeIconName(name)
  return registry.get(key) ?? UI_ICONS[key]
}

/** The path to draw for a name: unknown names warn once (with how to register them) and draw the fallback glyph. */
export function resolveIcon(name: string): string {
  const d = iconPath(name)
  if (d !== undefined) return d
  if (!warned.has(name)) {
    warned.add(name)
    console.warn(
      `[vessel-ui] Icon "${name}" is not registered. Import from '@vessel-ui/web' (registers every icon), ` +
        `import '@vessel-ui/web/all-icons', or call registerIcons({ ${normalizeIconName(name)}: … }).`,
    )
  }
  return UI_ICONS.extension as string
}
