'use client'
// `import '@unspoken/vessel-ui/all-icons'`: registers the whole icon set (≈180 KB, 60 KB gzipped), so that every name in
// `ICON_PATHS` draws. An app that uses a few icons passes them itself (`<Button icon={iconBolt}>`) or registers those
// (`registerIcons`). A client module, to be imported from one (in Next.js, the component around the app): components
// draw in the browser too, with a registry of its own.
import { ICON_PATHS, registerIcons } from '@unspoken/vessel-ui-core'

registerIcons(ICON_PATHS)
