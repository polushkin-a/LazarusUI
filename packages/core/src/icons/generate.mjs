// Regenerate the VesselUI icon set: Material Symbols, rounded, as the design draws them — 24×24 single-path SVGs,
// inlined here (no icon font, no icon library in the bundle). Every icon is its own named export (`iconPlayArrow`,
// and `iconPlayArrowFill` where the filled glyph differs), so a bundler keeps only the ones an app imports.
// Run: `npm run icons`.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const file = createRequire(import.meta.url).resolve('@iconify-json/material-symbols/icons.json')
const { icons, aliases } = JSON.parse(readFileSync(file, 'utf8'))

// Material Symbols names, as in https://fonts.google.com/icons
const NAMES = `
  // media
  play_arrow pause skip_next skip_previous music_note album mic mic_off headset headset_off person_off person
  graphic_eq videocam screen_share tag call_end notifications shuffle repeat repeat_one favorite lyrics
  // ui / chrome
  add close remove crop_square check search delete home settings tune chevron_left chevron_right arrow_back
  arrow_forward arrow_upward arrow_downward open_in_new open_in_full close_fullscreen restart_alt
  screen_rotation widgets edit edit_note info block dangerous warning error sync cloud_off lock diamond
  construction visibility visibility_off circle fiber_manual_record stop cancel add_photo_alternate star
  download refresh content_copy logout dark_mode light_mode qr_code_scanner swap_horiz do_not_disturb_on list
  view_list view_agenda space_dashboard
  // files / actions
  folder_open folder description link keyboard camera image upload_file rocket_launch sports_esports terminal
  language screenshot_monitor power_settings_new web_asset desktop_windows dvr extension palette animation
  interests
  // metrics
  monitoring insights speed thermostat mode_fan bolt electric_bolt sensors swap_vert network_ping avg_pace lan
  hard_drive memory memory_alt deployed_code developer_board battery_horiz_075 battery_full wifi
  signal_cellular_alt stadia_controller crisis_alert
  // arrows / toggles
  arrow_drop_down arrow_drop_up expand_more expand_less check_circle check_box check_box_outline_blank
  // misc
  code smartphone contrast flashlight_on flashlight_off wifi_off radio_button_unchecked grid_view search_off
  extension_off brightness_auto accessibility_new blur_on
  // sound / haptics / settings
  volume_up volume_down volume_off
  // media actions
  fast_forward fast_rewind replay_10 forward_10 playlist_add queue_music speaker favorite_border
  // playlists + queue
  library_music library_add radio explore new_releases auto_awesome music_off
  // grid chrome: turn a tile a quarter (w ↔ h)
  rotate_right vibration edgesensor_high schedule stay_current_portrait stay_current_landscape
  screen_lock_portrait wifi_find
  // communication
  forum headphones notifications_off lock_open call
  // actions (screenshot_monitor is mapped above)
  text_fields
  // pointer glyphs (hover / drag)
  arrow_selector_tool pan_tool
  // devices, apps and status
  key system_update_alt install_desktop download_done tv tv_off group groups storefront photo_library
  account_circle history trending_up apps bedtime emoji_events verified_user layers content_cut content_paste
  // recording and streaming
  live_tv replay save videocam_off movie bookmark
  // audio routing
  link_off podcasts cable earbuds computer public alt_route playlist_remove add_to_queue shield filter_alt
  noise_aware compress select_all touch_app settings_input_component speaker_phone headset_mic
  progress_activity speaker_group
  // weather
  sunny clear_night partly_cloudy_day partly_cloudy_night cloud foggy rainy rainy_heavy weather_snowy
  weather_mix thunderstorm weather_hail air humidity_percentage umbrella wb_twilight location_on calendar_month
  water_drop
  // action picker / multi action
  drag_indicator playlist_play help
  // everyday app actions
  menu more_vert more_horiz mail send share attach_file print filter_list sort login upload undo redo
  zoom_in zoom_out fullscreen fullscreen_exit first_page last_page archive inbox flag translate
  // people and conversations
  person_add chat comment thumb_up thumb_down
  // shop and money
  shopping_cart payments credit_card receipt_long local_shipping sell
  // text, tables and charts
  format_bold format_italic format_list_bulleted format_list_numbered table_chart bar_chart pie_chart
  // places and time
  map flight directions_car event timer
`
  .replace(/\/\/.*/g, '')
  .trim()
  .split(/\s+/)

// Names that Material Symbols has since given to another glyph's name.
const RENAMED = {
  headset: 'headphones',
  smartphone: 'mobile',
  stay_current_portrait: 'mobile',
  stay_current_landscape: 'mobile_landscape',
  screen_lock_portrait: 'mobile_lock_portrait',
  new_releases: 'release_alert',
  emoji_events: 'trophy',
  clear_night: 'moon_stars',
}

// Bold (weight 700) marks for the small boxes and steppers. The package has weight 400 only: these come from the
// same font (Material Symbols Rounded, opsz 24, wght 700).
const BOLD = {
  check_bold:
    'M9.55 14.3 17.57 6.27Q18.05 5.8 18.7 5.8Q19.35 5.8 19.83 6.28Q20.3 6.75 20.3 7.4Q20.3 8.05 19.83 8.52L10.68 17.68Q10.2 18.15 9.55 18.15Q8.9 18.15 8.43 17.68L4.17 13.42Q3.7 12.95 3.7 12.3Q3.7 11.65 4.18 11.17Q4.65 10.7 5.3 10.7Q5.95 10.7 6.43 11.17Z',
  remove_bold:
    'M5.73 13.57Q5.08 13.57 4.61 13.11Q4.15 12.65 4.15 12Q4.15 11.35 4.61 10.89Q5.08 10.42 5.73 10.42H18.28Q18.93 10.42 19.39 10.89Q19.85 11.35 19.85 12Q19.85 12.65 19.39 13.11Q18.93 13.57 18.28 13.57Z',
  add_bold:
    'M10.43 13.57H5.73Q5.08 13.57 4.61 13.11Q4.15 12.65 4.15 12Q4.15 11.35 4.61 10.89Q5.08 10.42 5.73 10.42H10.43V5.72Q10.43 5.07 10.89 4.61Q11.35 4.15 12 4.15Q12.65 4.15 13.11 4.61Q13.58 5.07 13.58 5.72V10.42H18.28Q18.93 10.42 19.39 10.89Q19.85 11.35 19.85 12Q19.85 12.65 19.39 13.11Q18.93 13.57 18.28 13.57H13.58V18.27Q13.58 18.93 13.11 19.39Q12.65 19.85 12 19.85Q11.35 19.85 10.89 19.39Q10.43 18.93 10.43 18.27Z',
}

/** The path of a Material Symbols glyph, or undefined. */
const glyph = (name) => {
  const body = (icons[name] ?? icons[aliases[name]?.parent])?.body
  if (!body) return undefined
  const d = /^<path fill="currentColor" d="([^"]+)"\/>$/.exec(body)?.[1]
  if (!d) throw new Error(`${name} is not a single path`)
  return d
}

const outlined = {}
const filled = {}
const missing = []
for (const name of NAMES) {
  if (name === 'favorite_border') {
    outlined[name] = glyph('favorite-outline-rounded') // the old name of an outlined `favorite`
    continue
  }
  const base = (RENAMED[name] ?? name).replaceAll('_', '-')
  const fill = glyph(`${base}-rounded`) ?? glyph(base) // `insights` has no rounded form: it is all dots
  const outline = glyph(`${base}-outline-rounded`) ?? fill
  if (!outline) missing.push(name)
  outlined[name] = outline
  if (fill !== outline) filled[`${name}_fill`] = fill
}
if (missing.length) {
  console.error(`Not in Material Symbols (see RENAMED): ${missing.join(', ')}`)
  process.exit(1)
}
Object.assign(outlined, BOLD)

// play_arrow → iconPlayArrow (a prefix, because some names are reserved words: delete, public …)
const ident = (name) => `icon${name.replace(/(^|_)([a-z0-9])/g, (_, __, c) => c.toUpperCase())}`
/** Words packed into ~110-column lines (the 400-line file cap). */
const pack = (words) => {
  const lines = []
  for (const w of words) {
    const last = lines.length - 1
    if (last >= 0 && lines[last].length + w.length < 110) lines[last] += ` ${w}`
    else lines.push(`  ${w}`)
  }
  return lines.join('\n')
}
const HEAD = `/**
 * GENERATED by ./generate.mjs (do not edit paths by hand): to add or change an icon, edit the names there and run
 * \`npm run icons\`. Glyphs: Material Symbols Rounded by Google — Apache 2.0, see NOTICE.
 */
`
const consts = (set) => Object.entries(set).map(([n, d]) => `export const ${ident(n)} = ${JSON.stringify(d)}`)
const write = (name, text) => writeFileSync(new URL(name, import.meta.url), text)

write('./paths.ts', `${HEAD}\n${consts(outlined).join('\n')}\n`)
write('./paths-fill.ts', `${HEAD}\n${consts(filled).join('\n')}\n`)
const all = { ...outlined, ...filled }
const kb = Math.round(Object.values(all).join('').length / 1000)
write(
  './all.ts',
  `${HEAD}
import {
${pack(Object.keys(outlined).map((n) => `${ident(n)},`))}
} from './paths'
import {
${pack(Object.keys(filled).map((n) => `${ident(n)},`))}
} from './paths-fill'

const ICONS = {
${pack(Object.keys(all).map((n) => `${n}: ${ident(n)},`))}
}

/**
 * Every icon by name — the whole set (≈${kb} KB). Import it only where you want all of them. A plain name is the
 * outlined glyph; \`<name>_fill\` is the filled one, where it differs.
 */
export const ICON_PATHS: Readonly<Record<string, string>> = ICONS
/** The names of the set. */
export type IconName = keyof typeof ICONS

/** The name drawn when an unknown icon is requested. */
export const ICON_FALLBACK = 'extension'
`,
)
console.log(`wrote ${Object.keys(outlined).length} icons, ${Object.keys(filled).length} of them filled too — ${kb} KB`)
