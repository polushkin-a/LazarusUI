// Regenerate the Lazarus UI icon set: general glyphs from @mdi/js, brand logos from simple-icons — both are
// clean 24×24 single-path SVGs, inlined here (no icon library in the bundle). Every icon is its own named
// export (`iconPlayArrow`), so a bundler keeps only the ones an app imports. Run: `npm run icons`.
import * as mdi from '@mdi/js'
import * as si from 'simple-icons'
import { writeFileSync } from 'node:fs'

// our name -> @mdi/js export
const MDI = {
  // media / plugins
  play_arrow: 'mdiPlay',
  pause: 'mdiPause',
  skip_next: 'mdiSkipNext',
  skip_previous: 'mdiSkipPrevious',
  music_note: 'mdiMusicNote',
  album: 'mdiAlbum',
  mic: 'mdiMicrophone',
  mic_off: 'mdiMicrophoneOff',
  headset: 'mdiHeadphones',
  headset_off: 'mdiHeadphonesOff',
  person_off: 'mdiAccountOff',
  person: 'mdiAccount',
  graphic_eq: 'mdiEqualizer',
  videocam: 'mdiVideo',
  screen_share: 'mdiMonitorShare',
  tag: 'mdiPound',
  call_end: 'mdiPhoneHangup',
  notifications: 'mdiBell',
  shuffle: 'mdiShuffle',
  repeat: 'mdiRepeat',
  repeat_one: 'mdiRepeatOnce',
  favorite: 'mdiHeart',
  lyrics: 'mdiTextBoxOutline',
  // ui / chrome
  add: 'mdiPlus',
  close: 'mdiClose',
  remove: 'mdiMinus',
  crop_square: 'mdiCropSquare',
  check: 'mdiCheck',
  search: 'mdiMagnify',
  delete: 'mdiDelete',
  home: 'mdiHome',
  settings: 'mdiCog',
  tune: 'mdiTune',
  chevron_left: 'mdiChevronLeft',
  chevron_right: 'mdiChevronRight',
  arrow_back: 'mdiArrowLeft',
  arrow_forward: 'mdiArrowRight',
  arrow_upward: 'mdiArrowUp',
  arrow_downward: 'mdiArrowDown',
  open_in_new: 'mdiOpenInNew',
  open_in_full: 'mdiArrowExpand',
  close_fullscreen: 'mdiArrowCollapse',
  restart_alt: 'mdiRestart',
  screen_rotation: 'mdiScreenRotation',
  widgets: 'mdiViewDashboard',
  edit: 'mdiPencil',
  edit_note: 'mdiNoteEditOutline',
  info: 'mdiInformation',
  block: 'mdiCancel',
  dangerous: 'mdiAlert',
  warning: 'mdiAlert',
  error: 'mdiAlertCircle',
  sync: 'mdiSync',
  cloud_off: 'mdiCloudOffOutline',
  lock: 'mdiLock',
  diamond: 'mdiDiamondStone',
  construction: 'mdiHammerWrench',
  visibility: 'mdiEye',
  visibility_off: 'mdiEyeOff',
  circle: 'mdiCircle',
  fiber_manual_record: 'mdiRecord',
  stop: 'mdiStop',
  cancel: 'mdiCloseCircle',
  add_photo_alternate: 'mdiImagePlus',
  star: 'mdiStar',
  download: 'mdiDownload',
  refresh: 'mdiRefresh',
  content_copy: 'mdiContentCopy',
  logout: 'mdiLogout',
  dark_mode: 'mdiWeatherNight',
  light_mode: 'mdiWhiteBalanceSunny',
  qr_code_scanner: 'mdiQrcodeScan',
  // files / actions
  folder_open: 'mdiFolderOpen',
  folder: 'mdiFolder',
  description: 'mdiFileDocumentOutline',
  link: 'mdiLinkVariant',
  keyboard: 'mdiKeyboard',
  camera: 'mdiCamera',
  image: 'mdiImage',
  upload_file: 'mdiFileUpload',
  rocket_launch: 'mdiRocketLaunch',
  sports_esports: 'mdiController',
  terminal: 'mdiConsole',
  language: 'mdiWeb',
  screenshot_monitor: 'mdiMonitorScreenshot',
  power_settings_new: 'mdiPower',
  web_asset: 'mdiWeb',
  desktop_windows: 'mdiMonitor',
  dvr: 'mdiViewListOutline',
  extension: 'mdiPuzzle',
  // telemetry / sensors
  monitoring: 'mdiChartLine',
  insights: 'mdiChartBellCurve',
  speed: 'mdiSpeedometer',
  thermostat: 'mdiThermometer',
  mode_fan: 'mdiFan',
  bolt: 'mdiFlash',
  electric_bolt: 'mdiLightningBolt',
  sensors: 'mdiAccessPoint',
  swap_vert: 'mdiSwapVertical',
  network_ping: 'mdiWan',
  avg_pace: 'mdiClockOutline',
  lan: 'mdiLan',
  hard_drive: 'mdiHarddisk',
  memory: 'mdiMemory',
  memory_alt: 'mdiMemory',
  deployed_code: 'mdiCubeOutline',
  developer_board: 'mdiExpansionCardVariant',
  battery_horiz_075: 'mdiBattery70',
  battery_full: 'mdiBattery',
  wifi: 'mdiWifi',
  signal_cellular_alt: 'mdiSignalCellular3',
  stadia_controller: 'mdiControllerClassic',
  // arrows / toggles
  arrow_drop_down: 'mdiMenuDown',
  arrow_drop_up: 'mdiMenuUp',
  expand_more: 'mdiChevronDown',
  expand_less: 'mdiChevronUp',
  check_circle: 'mdiCheckCircle',
  check_box: 'mdiCheckboxMarked',
  check_box_outline_blank: 'mdiCheckboxBlankOutline',
  // misc
  code: 'mdiCodeTags',
  smartphone: 'mdiCellphone',
  contrast: 'mdiCircleHalfFull',
  flashlight_on: 'mdiFlashlight',
  flashlight_off: 'mdiFlashlightOff',
  wifi_off: 'mdiWifiOff',
  radio_button_unchecked: 'mdiCheckboxBlankCircleOutline',
  grid_view: 'mdiViewGridOutline',
  search_off: 'mdiMagnifyClose',
  extension_off: 'mdiPuzzleRemove',
  brightness_auto: 'mdiBrightnessAuto',
  // sound / haptics / settings
  volume_up: 'mdiVolumeHigh',
  volume_down: 'mdiVolumeMedium',
  volume_off: 'mdiVolumeOff',
  // Spotify actions
  fast_forward: 'mdiFastForward',
  fast_rewind: 'mdiRewind',
  replay_10: 'mdiRewind10',
  forward_10: 'mdiFastForward10',
  playlist_add: 'mdiPlaylistPlus',
  queue_music: 'mdiPlaylistMusic',
  speaker: 'mdiSpeaker',
  favorite_border: 'mdiHeartOutline',
  // Playlists wall + Queue (canon "Block - Spotify Playlists - Queue")
  library_music: 'mdiMusicBoxMultiple',
  library_add: 'mdiPlusBoxMultiple',
  radio: 'mdiRadio',
  explore: 'mdiCompass',
  new_releases: 'mdiNewBox',
  auto_awesome: 'mdiCreation',
  music_off: 'mdiMusicOff',
  // Tile chrome: turn a tile a quarter (w ↔ h)
  rotate_right: 'mdiRotateRight',
  vibration: 'mdiVibrate',
  edgesensor_high: 'mdiCellphoneSound',
  schedule: 'mdiClockOutline',
  stay_current_portrait: 'mdiCellphone',
  screen_lock_portrait: 'mdiCellphoneLock',
  wifi_find: 'mdiWifiSettings',
  // All-tiles reference: Discord tab + Discord tiles
  forum: 'mdiForum',
  headphones: 'mdiHeadphones',
  notifications_off: 'mdiBellOff',
  lock_open: 'mdiLockOpenVariant',
  call: 'mdiPhone',
  // action kinds (canon act() glyphs; screenshot_monitor is mapped above)
  text_fields: 'mdiFormatSize',
  // pointer glyphs drawn over the Tile-states reference (hover / drag)
  arrow_selector_tool: 'mdiCursorDefault',
  pan_tool: 'mdiHandBackRight',
  // Steam tiles (canon "Block - Steam Tiles")
  key: 'mdiKey',
  system_update_alt: 'mdiUpdate',
  install_desktop: 'mdiMonitorArrowDown',
  download_done: 'mdiCheckCircleOutline',
  tv: 'mdiTelevision',
  tv_off: 'mdiTelevisionOff',
  group: 'mdiAccountMultiple',
  groups: 'mdiAccountGroup',
  storefront: 'mdiStorefront',
  photo_library: 'mdiImageMultiple',
  account_circle: 'mdiAccountCircle',
  history: 'mdiHistory',
  trending_up: 'mdiTrendingUp',
  apps: 'mdiApps',
  bedtime: 'mdiPowerSleep',
  emoji_events: 'mdiTrophy',
  verified_user: 'mdiShieldCheck',
  layers: 'mdiLayers',
  content_cut: 'mdiContentCut',
  content_paste: 'mdiContentPaste',
  // OBS
  live_tv: 'mdiBroadcast',
  replay: 'mdiReplay',
  save: 'mdiContentSave',
  videocam_off: 'mdiVideoOff',
  movie: 'mdiMovieOpen',
  bookmark: 'mdiBookmark',
  // Wave Link
  link_off: 'mdiLinkOff',
  podcasts: 'mdiPodcast',
  cable: 'mdiCableData',
  earbuds: 'mdiEarbuds',
  computer: 'mdiMonitor',
  public: 'mdiWeb',
  alt_route: 'mdiCallSplit',
  playlist_remove: 'mdiPlaylistRemove',
  add_to_queue: 'mdiApplicationImport',
  shield: 'mdiShield',
  filter_alt: 'mdiFilter',
  noise_aware: 'mdiWaveform',
  compress: 'mdiArrowCollapseVertical',
  select_all: 'mdiSelectAll',
  touch_app: 'mdiGestureTap',
  settings_input_component: 'mdiAudioInputRca',
  speaker_phone: 'mdiDeskphone',
  headset_mic: 'mdiHeadset',
  progress_activity: 'mdiLoading',
  speaker_group: 'mdiSpeakerMultiple',
  // Weather (Material Symbols names, so they match the design canon)
  sunny: 'mdiWeatherSunny',
  clear_night: 'mdiWeatherNight',
  partly_cloudy_day: 'mdiWeatherPartlyCloudy',
  partly_cloudy_night: 'mdiWeatherNightPartlyCloudy',
  cloud: 'mdiWeatherCloudy',
  foggy: 'mdiWeatherFog',
  rainy: 'mdiWeatherRainy',
  rainy_heavy: 'mdiWeatherPouring',
  weather_snowy: 'mdiWeatherSnowy',
  weather_mix: 'mdiWeatherSnowyRainy',
  thunderstorm: 'mdiWeatherLightning',
  weather_hail: 'mdiWeatherHail',
  air: 'mdiWeatherWindy',
  humidity_percentage: 'mdiWaterPercent',
  umbrella: 'mdiUmbrellaOutline',
  wb_twilight: 'mdiWeatherSunsetUp',
  location_on: 'mdiMapMarkerOutline',
  calendar_month: 'mdiCalendarMonth',
  // action picker / multi action
  drag_indicator: 'mdiDragVertical',
  playlist_play: 'mdiPlaylistPlay',
  help: 'mdiHelp',
}

// our name -> simple-icons export (brand logos)
const BRAND = { discord: 'siDiscord', spotify: 'siSpotify', steam: 'siSteam', obs: 'siObsstudio' }

// Glyphs MDI lacks, derived by hand: stay_current_landscape = mdiCellphone rotated 90°.
const CUSTOM = {
  stay_current_landscape:
    'M5,17L5,7L19,7L19,17M23,17L23,7C23,5.89 22.11,5 21,5L3,5A2,2 0 0,0 1,7L1,17A2,2 0 0,0 3,19L21,19C22.11,19 23,18.1 23,17Z',
}

const out = { ...CUSTOM }
const missing = []
for (const [name, ex] of Object.entries(MDI)) {
  // biome-ignore lint/performance/noDynamicNamespaceImportAccess: a dev-time generator picking icons by name, not a bundle
  const d = mdi[ex]
  if (typeof d === 'string' && d) out[name] = d
  else missing.push(`${name} -> @mdi/js:${ex}`)
}
for (const [name, ex] of Object.entries(BRAND)) {
  // biome-ignore lint/performance/noDynamicNamespaceImportAccess: a dev-time generator picking icons by name, not a bundle
  const d = si[ex]?.path
  if (typeof d === 'string' && d) out[name] = d
  else missing.push(`${name} -> simple-icons:${ex}`)
}
if (missing.length) {
  console.error(`MISSING (fix the mapping):\n${missing.join('\n')}`)
  process.exit(1)
}

// play_arrow → iconPlayArrow (a prefix, because some names are reserved words: delete, public …)
const ident = (name) => `icon${name.replace(/(^|_)([a-z0-9])/g, (_, __, c) => c.toUpperCase())}`
const names = Object.keys(out)
const consts = names.map((n) => `export const ${ident(n)} = ${JSON.stringify(out[n])}`).join('\n')
// The name → path map, packed into ~110-column lines (the 400-line file cap).
const map = []
for (const n of names) {
  const entry = `${n}: ${ident(n)},`
  const last = map.length - 1
  if (last >= 0 && map[last].length + entry.length < 110) map[last] += ` ${entry}`
  else map.push(`  ${entry}`)
}
const ts = `/**
 * Lazarus UI icon set — GENERATED by ./generate.mjs (do not edit paths by hand). General glyphs come from
 * @mdi/js (Material Design Icons) and brand logos from simple-icons; both are clean 24×24 single-path SVGs.
 * Each icon is a named export, so importing a few (\`registerIcons({ bolt: iconBolt })\`) bundles only those;
 * \`ICON_PATHS\` is the whole set by name. To add or change one, edit the mapping in generate.mjs and run
 * \`npm run icons\`.
 * Licences: Material Design Icons — Apache 2.0; Simple Icons — CC0, the logos are their owners' trademarks.
 * See NOTICE.
 */

${consts}

/** Every icon by name — the whole set (≈70 KB). Import it only where you want all of them. */
export const ICON_PATHS: Record<string, string> = {
${map.join('\n')}
}

/** The name drawn when an unknown icon is requested. */
export const ICON_FALLBACK = 'extension'
`
writeFileSync(new URL('./paths.ts', import.meta.url), ts)
console.log(`wrote paths.ts — ${names.length} icons`)
