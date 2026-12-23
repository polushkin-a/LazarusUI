// What a link does when it is pressed, on each platform.
import { type GestureResponderEvent, Linking, Platform } from 'react-native'

/**
 * Props that make a `Text` or `Pressable` follow `href`. In the browser react-native-web renders an `<a href>`, so the
 * browser follows it (and can open it in a new tab); on a phone a press asks the system to open the URL. `onClick`
 * runs first, and its `event.preventDefault()` stops the link, as on the DOM.
 */
export function linkProps(href: string, external?: boolean, onClick?: (e: GestureResponderEvent) => void) {
  if (Platform.OS === 'web')
    return { href, hrefAttrs: external ? { target: '_blank', rel: 'noreferrer' } : undefined, onPress: onClick }
  return {
    onPress: (e: GestureResponderEvent) => {
      onClick?.(e)
      if (e?.defaultPrevented || e?.isDefaultPrevented?.()) return
      Linking.openURL(href).catch((err) => console.warn(`[vessel-ui] cannot open ${href}`, err))
    },
  }
}
