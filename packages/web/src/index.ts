// @vessel-ui/web — React DOM renderer: controls, the DOM tile chrome and the mouse-driven GridCanvas, styled by
// one static CSS file per component (BEM classes inside `@layer vessel`; see docs/STYLING.md). Re-exports
// @vessel-ui/core, so an app imports everything from one place. Colours come from the theme's CSS vars — call
// `useThemeVars(theme)` (or wrap in `<ThemeScope>`) and render `<VesselGlobalStyle fonts />` to load the fonts from
// Google Fonts. The root entry draws every icon by name; per-component imports register only what they use (see
// Icon.tsx).
import './all-icons'

export * from '@vessel-ui/core'
export * from './system'
export * from './theme'
export * from './Icon'
export * from './chrome'

// layout & typography
export * from './components/layout'

// controls — one module per component
export * from './components/accordion'
export * from './components/alert'
export * from './components/avatar'
export * from './components/badge'
export * from './components/breadcrumbs'
export * from './components/buttons'
export * from './components/card'
export * from './components/check'
export * from './components/chip'
export * from './components/connectedgroup'
export * from './components/dialog'
export * from './components/drawer'
export * from './components/emptystate'
export * from './components/fader'
export * from './components/field'
export * from './components/fieldlabel'
export * from './components/files'
export * from './components/floatbar'
export * from './components/icongrid'
export * from './components/link'
export * from './components/listrow'
export * from './components/menu'
export * from './components/menubutton'
export * from './components/multiselect'
export * from './components/note'
export * from './components/pages'
export * from './components/popover'
export * from './components/progress'
export * from './components/radio'
export * from './components/scrolltabs'
export * from './components/search'
export * from './components/secret'
export * from './components/segmented'
export * from './components/select'
export * from './components/shortcut'
export * from './components/slider'
export * from './components/stepper'
export * from './components/tabs'
export * from './components/textfield'
export * from './components/toast'
export * from './components/toastregion'
export * from './components/toggle'
export * from './components/tooltip'
export * from './components/tree'

// grid
export * from './grid/types'
export * from './grid/GridCanvas'
export { GridTile, type ResizeEdge } from './grid/GridTile'
