/**
 * Naming a key for a shortcut recorder — shared by the DOM recorder (`@unspoken/vessel-ui`) and its react-native-web
 * twin (`@unspoken/vessel-ui-native`), so both write the same combo for the same keys.
 */

/** The part of a keyboard event a key's name is read from (a DOM `KeyboardEvent` fits). */
export interface KeyPress {
  key: string
  code: string
  shiftKey: boolean
  altKey: boolean
  ctrlKey?: boolean
}

/** The key itself, not what the modifiers made of it: Shift+1 is "1" (not "!"), Option+S "S" (not "ß"). A letter or
 * digit is named as the layout writes it (AZERTY's Shift+Z is "Z", a Russian layout's Shift+Я is "Я"); the key's
 * place (`code`) names it where a modifier made something else of it — a symbol under Shift / AltGr, anything
 * under Alt / Option alone (on a Mac it types ß, å, π…), a dead key. `pretty` renames keys (Control → Ctrl,
 * " " → Space…); the name comes back in upper case. */
export function keyName(e: KeyPress, pretty: Record<string, string> = {}): string {
  const place = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : /^Digit\d$/.test(e.code) ? e.code.slice(5) : null
  if (place) {
    const char = e.key.length === 1
    const symbol = char && (e.shiftKey || e.altKey) && !/[\p{L}\p{N}]/u.test(e.key)
    const option = char && e.altKey && !e.ctrlKey
    if (symbol || option || e.key === 'Dead') return place
  }
  return (pretty[e.key] ?? e.key).toUpperCase()
}

/** Whether a platform is one of Apple's, where Ctrl + click is a right click and Cmd does what Ctrl does elsewhere. */
export const onApple = (platform = ''): boolean => /mac|iphone|ipad/i.test(platform)

/** What the Meta key is called on a platform, by its name in the browser (`navigator.platform`): Cmd on Apple's, Win on
 * Windows, Meta elsewhere. */
export const metaName = (platform = ''): string => (onApple(platform) ? 'Cmd' : /win/i.test(platform) ? 'Win' : 'Meta')
