// @lazarus-ui/web — React DOM renderer: controls, the DOM tile chrome and the mouse-driven GridCanvas, styled by
// one static CSS file per component (BEM classes inside `@layer lazarus`; see docs/STYLING.md). Re-exports
// @lazarus-ui/core, so an app imports everything from one place. Colours come from the theme's CSS vars — call
// `useThemeVars(theme)` (or wrap in `<ThemeScope>`) and render `<LazarusGlobalStyle />` for the fonts.
// The root entry draws every icon by name; per-component imports register only what they use (see Icon.tsx).
import './all-icons'

export * from '@lazarus-ui/core'
export * from './system'
export * from './theme'
export * from './Icon'
export * from './chrome'

// layout & typography
export * from './components/layout'

// controls
export * from './components/buttons'
export * from './components/nav'
export * from './components/groups'
export * from './components/inputs'
export * from './components/stepper'
export * from './components/files'
export * from './components/shortcut'
export * from './components/fader'
export * from './components/tree'
export * from './components/feedback'
export * from './components/recorder'
export * from './components/surfaces'
export * from './components/fields'
export * from './components/pages'
export * from './components/floatbar'

// grid
export * from './grid/types'
export * from './grid/GridCanvas'
export { GridTile, type ResizeEdge } from './grid/GridTile'
