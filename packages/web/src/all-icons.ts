// Registers the whole icon set (≈180 KB, 60 KB gzipped), so every name in `ICON_PATHS` draws. The root entry
// (`@vessel-ui/web`) imports this for you; per-component imports can opt in with
// `import '@vessel-ui/web/all-icons'` — or register only what they use with `registerIcons`.
import { ICON_PATHS, registerIcons } from '@vessel-ui/core'

registerIcons(ICON_PATHS)
