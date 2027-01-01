// The one source of the CSS the components share on the web: font stacks, the spring easings and every
// keyframe the tiles / controls animate with. React Native ignores it; on the web `@unspoken/vessel-ui-native` injects
// VESSEL_CSS once (`injectWebStyles`), and `@unspoken/vessel-ui` ships MOTION_CSS as the static file
// styles/motion.css (`npm run css` writes it; a test fails when it is stale).
// Colours are NOT here — they come from the Theme (`themeCssVars`).

const spring = (pts: number[]) => `linear(${pts.join(', ')})`

/** The spring curves of the design — overshoot for pop/resize chrome (`--vsl-sp-fast`, `--vsl-sp-def`) and a settle
 * (`--vsl-fx`). */
export const EASINGS = {
  '--vsl-sp-fast': spring([
    0, 0.035, 0.125, 0.248, 0.386, 0.525, 0.657, 0.773, 0.872, 0.95, 1.01, 1.051, 1.078, 1.091, 1.095, 1.091, 1.082,
    1.07, 1.057, 1.044, 1.032, 1.021, 1.012, 1.004, 0.999, 0.995, 0.992, 0.991, 0.991, 0.991, 0.992, 0.993, 0.995,
    0.996, 0.997, 0.998, 1,
  ]),
  '--vsl-sp-def': spring([
    0, 0.024, 0.086, 0.17, 0.266, 0.365, 0.462, 0.554, 0.637, 0.711, 0.775, 0.829, 0.874, 0.911, 0.94, 0.963, 0.98,
    0.993, 1.002, 1.008, 1.012, 1.014, 1.015, 1.015, 1.014, 1.013, 1.012, 1.01, 1.009, 1.007, 1.006, 1.005, 1.004,
    1.003, 1.002, 1.001, 1,
  ]),
  '--vsl-fx': spring([
    0, 0.028, 0.093, 0.179, 0.272, 0.365, 0.452, 0.533, 0.605, 0.668, 0.723, 0.77, 0.81, 0.843, 0.872, 0.895, 0.914,
    0.93, 0.943, 0.954, 0.963, 0.97, 0.976, 0.981, 0.984, 0.987, 0.99, 0.992, 0.994, 0.995, 0.996, 0.997, 0.997, 0.998,
    0.998, 0.999, 1,
  ]),
} as const

export const FONT_STACKS = {
  '--vsl-font-ui': 'Onest, system-ui, -apple-system, "Segoe UI", sans-serif',
  '--vsl-font-mono': '"Geist Mono", ui-monospace, monospace',
} as const

/** Google Fonts stylesheet for the two families (web only; native loads them with expo-font). */
export const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Onest:wght@100..900&family=Geist+Mono:wght@100..900&display=swap'

// Every keyframe the components name. The alert ring fades between a quarter and full; under Reduce Motion it is a double
// ring that holds still (it is the alert, so it stays).
const KEYFRAMES = `@keyframes vslAlert { 0%, 100% { box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--vsl-crit) 25%, transparent); } 50% { box-shadow: 0 0 0 2.5px var(--vsl-crit); } }
@keyframes vslWave { from { transform: translateX(0); } to { transform: translateX(calc(-28px * var(--vsl-scale, 1))); } }
@keyframes vslPulse { 0%, 100% { opacity: 0.35; } 50% { opacity: 1; } }
@keyframes vslIndet { 0% { left: -35%; } 100% { left: 100%; } }
@keyframes vslShimmer { to { background-position: 200% 0; } }
@keyframes vslToastBar { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@keyframes vslArrowIn { from { transform: scale(0.4); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes vslMorphBtn { 0%, 100% { border-radius: 2px; transform: rotate(0deg); } 50% { border-radius: 50%; transform: rotate(180deg); } }
@media (prefers-reduced-motion: reduce) { @keyframes vslAlert { 0%, 100% { box-shadow: 0 0 0 2.5px var(--vsl-crit), 0 0 0 5px color-mix(in srgb, var(--vsl-crit) 25%, transparent); } } }
`

// Native components key `fontFamily` on the expo-google-fonts names (`GeistMono_700Bold`, `Onest_600SemiBold`, …) so
// the same style works on a device. On the web, alias those names to the real variable fonts — one woff2 per
// family and script serves every weight, so each alias just pins a weight. The browser loads a script's file only once
// a page shows a character from its `unicode-range` (Google Fonts' own ranges, which pair with these files).
const GEIST = {
  latin: 'https://fonts.gstatic.com/s/geistmono/v6/or3nQ6H-1_WfwkMZI_qYFrcdmg.woff2',
  latinExt: 'https://fonts.gstatic.com/s/geistmono/v6/or3nQ6H-1_WfwkMZI_qYFrkdmgPn.woff2',
  cyrillic: 'https://fonts.gstatic.com/s/geistmono/v6/or3nQ6H-1_WfwkMZI_qYFrMdmgPn.woff2',
}
const ONEST: Record<keyof typeof GEIST, string> = {
  latin: 'https://fonts.gstatic.com/s/onest/v11/gNMKW3F-SZuj7xmf-HY.woff2',
  latinExt: 'https://fonts.gstatic.com/s/onest/v11/gNMKW3F-SZuj7xmR-HY6EQ.woff2',
  cyrillic: 'https://fonts.gstatic.com/s/onest/v11/gNMKW3F-SZuj7xmb-HY6EQ.woff2',
}
const RANGES: [keyof typeof GEIST, string][] = [
  ['cyrillic', 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116'],
  [
    'latinExt',
    'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
  ],
  [
    'latin',
    'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
  ],
]
const ALIASES: [string, number, typeof ONEST][] = [
  ['GeistMono_400Regular', 400, GEIST],
  ['GeistMono_500Medium', 500, GEIST],
  ['GeistMono_600SemiBold', 600, GEIST],
  ['GeistMono_700Bold', 700, GEIST],
  ['Onest_400Regular', 400, ONEST],
  ['Onest_500Medium', 500, ONEST],
  ['Onest_600SemiBold', 600, ONEST],
  ['Onest_700Bold', 700, ONEST],
  ['Onest_800ExtraBold', 800, ONEST],
]
const FONT_FACES = ALIASES.flatMap(([name, w, files]) =>
  RANGES.map(
    ([script, range]) =>
      `@font-face { font-family: '${name}'; font-weight: ${w}; font-display: swap; src: url('${files[script]}') format('woff2'); unicode-range: ${range}; }`,
  ),
).join('\n')

/** `:root` vars (fonts + easings) + every keyframe: what the DOM components animate with. */
export const MOTION_CSS = `:root { ${Object.entries({ ...FONT_STACKS, ...EASINGS })
  .map(([k, v]) => `${k}: ${v};`)
  .join(' ')} }
${KEYFRAMES}`

/** MOTION_CSS + the font-name aliases React Native Web needs for the expo font names. */
export const VESSEL_CSS = `${MOTION_CSS}
${FONT_FACES}
`
