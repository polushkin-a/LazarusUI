// Registers the whole icon set (≈70 KB), so every name in `ICON_PATHS` draws. The root entry
// (`@lazarus-ui/web`) imports this for you; per-component imports can opt in with
// `import '@lazarus-ui/web/all-icons'` — or register only what they use with `registerIcons`.
import { ICON_PATHS, registerIcons } from '@lazarus-ui/core'

registerIcons(ICON_PATHS)
