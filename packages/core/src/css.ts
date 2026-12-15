// The one source of the CSS the components share on the web: font stacks, the canon spring easings and every
// keyframe the tiles / controls animate with. React Native ignores it; on the web `@lazarus-ui/native` injects
// LAZARUS_CSS once (`injectWebStyles`), and `@lazarus-ui/web` ships MOTION_CSS as the static file
// styles/motion.css (`npm run css` writes it; a test fails when it is stale).
// Colours are NOT here — they come from the Theme (`themeCssVars`).

const spring = (pts: number[]) => `linear(${pts.join(', ')})`

/** Canon v2 spring curves — overshoot for pop/resize chrome (`--sp-fast`, `--sp-def`) and a settle (`--fx`). */
export const EASINGS = {
  '--sp-fast': spring([
    0, 0.035, 0.125, 0.248, 0.386, 0.525, 0.657, 0.773, 0.872, 0.95, 1.01, 1.051, 1.078, 1.091, 1.095, 1.091, 1.082,
    1.07, 1.057, 1.044, 1.032, 1.021, 1.012, 1.004, 0.999, 0.995, 0.992, 0.991, 0.991, 0.991, 0.992, 0.993, 0.995,
    0.996, 0.997, 0.998, 1,
  ]),
  '--sp-def': spring([
    0, 0.024, 0.086, 0.17, 0.266, 0.365, 0.462, 0.554, 0.637, 0.711, 0.775, 0.829, 0.874, 0.911, 0.94, 0.963, 0.98,
    0.993, 1.002, 1.008, 1.012, 1.014, 1.015, 1.015, 1.014, 1.013, 1.012, 1.01, 1.009, 1.007, 1.006, 1.005, 1.004,
    1.003, 1.002, 1.001, 1,
  ]),
  '--fx': spring([
    0, 0.028, 0.093, 0.179, 0.272, 0.365, 0.452, 0.533, 0.605, 0.668, 0.723, 0.77, 0.81, 0.843, 0.872, 0.895, 0.914,
    0.93, 0.943, 0.954, 0.963, 0.97, 0.976, 0.981, 0.984, 0.987, 0.99, 0.992, 0.994, 0.995, 0.996, 0.997, 0.997, 0.998,
    0.998, 0.999, 1,
  ]),
} as const

export const FONT_STACKS = {
  '--font-ui': 'Onest, system-ui, -apple-system, "Segoe UI", sans-serif',
  '--font-mono': '"Geist Mono", ui-monospace, monospace',
} as const

/** Google Fonts stylesheet for the two families (web only; native loads them with expo-font). */
export const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Onest:wght@400..800&family=Geist+Mono:wght@400..800&display=swap'

// Every keyframe the components name. Under Reduce Motion the alert ring stays (it is the alert) but holds still.
const KEYFRAMES = `@keyframes lzAlert { 0%, 100% { box-shadow: 0 0 0 3px var(--crit); } 50% { box-shadow: 0 0 0 7px color-mix(in srgb, var(--crit) 30%, transparent); } }
@keyframes lzEq { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
@keyframes lzWave { from { transform: translateX(0); } to { transform: translateX(-28px); } }
@keyframes lzMarq { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes lzPulse { 0%, 100% { opacity: 0.35; } 50% { opacity: 1; } }
@keyframes lzIndet { 0% { left: -35%; } 100% { left: 100%; } }
@keyframes lzShimmer { to { background-position: 200% 0; } }
@keyframes lzToastBar { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@keyframes lzArrowIn { from { transform: scale(0.4); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes lzMorph { 0%, 100% { border-radius: 42% 58% 60% 40% / 45% 45% 55% 55%; } 33% { border-radius: 60% 40% 45% 55% / 55% 55% 45% 45%; } 66% { border-radius: 45% 55% 58% 42% / 60% 40% 55% 45%; } }
@keyframes lzMorphBtn { 0%, 100% { border-radius: 2px; transform: rotate(0deg); } 50% { border-radius: 50%; transform: rotate(180deg); } }
@media (prefers-reduced-motion: reduce) { @keyframes lzAlert { 0%, 100% { box-shadow: 0 0 0 3px var(--crit); } } }
`

// The tiles key `fontFamily` on the expo-google-fonts names (`GeistMono_700Bold`, `Onest_600SemiBold`, …) so
// the same style works on a phone. On the web, alias those names to the real variable fonts — one woff2 per
// family serves every weight, so each alias just pins a weight.
const GEIST = 'https://fonts.gstatic.com/s/geistmono/v6/or3nQ6H-1_WfwkMZI_qYFrcdmg.woff2'
const ONEST = 'https://fonts.gstatic.com/s/onest/v11/gNMKW3F-SZuj7xmf-HY.woff2'
const ALIASES: [string, number, string][] = [
  ['GeistMono_400Regular', 400, GEIST],
  ['GeistMono_700Bold', 700, GEIST],
  ['GeistMono_800ExtraBold', 800, GEIST],
  ['Onest_400Regular', 400, ONEST],
  ['Onest_600SemiBold', 600, ONEST],
  ['Onest_700Bold', 700, ONEST],
  ['Onest_800ExtraBold', 800, ONEST],
]
// Figtree 800 — the lyrics face (closest open match to Spotify Mix); Latin + Latin-ext subsets of the variable font.
const FIGTREE = [
  [
    'https://fonts.gstatic.com/s/figtree/v9/_Xms-HUzqDCFdgfMm4S9DQ.woff2',
    'U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122, U+2212',
  ],
  [
    'https://fonts.gstatic.com/s/figtree/v9/_Xms-HUzqDCFdgfMm4q9DbZs.woff2',
    'U+0100-02BA, U+02BD-02FF, U+1E00-1EFF, U+A720-A7FF',
  ],
]
const FONT_FACES = [
  ...ALIASES.map(
    ([name, w, src]) => `@font-face { font-family: '${name}'; font-weight: ${w}; src: url('${src}') format('woff2'); }`,
  ),
  ...FIGTREE.map(
    ([src, range]) =>
      `@font-face { font-family: 'Figtree_800ExtraBold'; font-weight: 800; src: url('${src}') format('woff2'); unicode-range: ${range}; }`,
  ),
].join('\n')

/** `:root` vars (fonts + easings) + every keyframe: what the DOM components animate with. */
export const MOTION_CSS = `:root { ${Object.entries({ ...FONT_STACKS, ...EASINGS })
  .map(([k, v]) => `${k}: ${v};`)
  .join(' ')} }
${KEYFRAMES}`

/** MOTION_CSS + the font-name aliases React Native Web needs for the expo font names. */
export const LAZARUS_CSS = `${MOTION_CSS}
${FONT_FACES}
`
