import { Platform } from 'react-native'
import { FONTS_URL, LAZARUS_CSS, type Theme, themeCssVars } from '@lazarus-ui/core'

/**
 * On the web (react-native-web), the tiles animate a few things with CSS (equalizer, wave progress, marquee,
 * alert pulse) and read the theme from CSS vars in places. Call once at startup — or with a Theme to also set
 * the colour vars on <html>. A no-op on iOS/Android.
 */
export function injectWebStyles(theme?: Theme, opts: { fonts?: boolean } = {}): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return
  if (!document.getElementById('lazarus-ui-css')) {
    const style = document.createElement('style')
    style.id = 'lazarus-ui-css'
    style.textContent = LAZARUS_CSS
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
