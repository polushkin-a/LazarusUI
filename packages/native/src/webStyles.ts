import { Platform } from 'react-native'
import { type Theme, themeCssVars } from '@unspoken/vessel-ui-core'
import { FONTS_URL, VESSEL_CSS } from '@unspoken/vessel-ui-core/internal'

/**
 * On the web (react-native-web), the components animate a few things with CSS (wave progress, shimmer, the alert
 * pulse) and read the theme from CSS vars in places. Call once at startup — or with a Theme to also set
 * the colour vars on <html>. A no-op on iOS/Android.
 */
export function injectWebStyles(theme?: Theme, opts: { fonts?: boolean } = {}): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return
  if (!document.getElementById('vessel-ui-css')) {
    const style = document.createElement('style')
    style.id = 'vessel-ui-css'
    style.textContent = VESSEL_CSS
    document.head.appendChild(style)
    if (opts.fonts !== false) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = FONTS_URL
      document.head.appendChild(link)
    }
  }
  if (theme) {
    for (const [k, v] of Object.entries(themeCssVars(theme))) document.documentElement.style.setProperty(k, v)
  }
}
