// How a Windows audio output reads on a tile — canon "Block - Wave Link Tiles" §06 (tiles.js `outName` / `outShort`).
import { txt } from './text'
// Wave Link reports outputs by their Windows names, "Role (Device)": "Speakers (2- Logitech G733 Gaming Headset)",
// "1 - OMEN 27i IPS (AMD High Definition Audio Device)".

export interface OutName {
  /** The device, or the role when the device is a generic driver ("OMEN 27i IPS" over "AMD High Definition Audio"). */
  title: string
  /** The other part ("Speakers", "AMD High Definition Audio"); virtual devices say so. */
  sub: string
  /** A short subtitle for narrow rows ("AMD", "Realtek USB", "Virtual"). */
  subS: string
  /** One or two words for a compact tile or a two-column row — unique among the offered once `outShort` ran. */
  short: string
  glyph: string
}

const GEN_ROLE =
  /^(speakers?|headphones?|headset|headset earphone|line out|digital output|echo cancelling speakerphone|speakerphone)$/i
const GEN_DEV = /(high definition audio|usb\s?2?\.?0? audio|realtek|audio device$|nvidia|amd)/i
const FILL = /^(gaming|headset|wireless|audio|device|virtual|interface|usb2\.0|high|definition|echo|cancelling)$/i
const BRAND =
  /^(logitech|elgato|steelseries|razer|corsair|hyperx|sony|samsung|apple|jbl|bose|sennheiser|beyerdynamic|audio-technica|asus|msi)$/i
const VIRTUAL = /virtual|steam streaming|cable/i

/** The glyph a device name suggests. */
export function outGlyph(raw: string): string {
  if (/elgato wave/i.test(raw)) return 'graphic_eq'
  if (/virtual|steam streaming|vb-|cable|voicemeeter/i.test(raw)) return 'cable'
  if (/high definition audio|nvidia|display|hdmi|omen|monitor/i.test(raw)) return 'desktop_windows'
  if (/spdif|optical|digital/i.test(raw)) return 'settings_input_component'
  if (/speakerphone|dock/i.test(raw)) return 'speaker_phone'
  if (/headset/i.test(raw)) return 'headset_mic'
  if (/buds|airpods/i.test(raw)) return 'earbuds'
  if (/headphone/i.test(raw)) return 'headphones'
  return 'speaker'
}

/** Split "Role (Device)", drop numeric prefixes ("2- ", "1 - ") and a trailing "Device", pick the title. */
export function outName(raw: string): OutName {
  const clean = (x: string) =>
    x
      .replace(/^\s*\d+\s*-\s*/, '')
      .replace(/\s+device$/i, '')
      .trim()
  const m = raw.match(/^(.*?)\s*\((.*)\)\s*$/)
  let title: string
  let sub: string
  if (!m) {
    title = clean(raw)
    sub = /elgato wave/i.test(raw) ? txt().waveDevice : ''
  } else {
    const role = clean(m[1])
    const dev = clean(m[2])
    if (GEN_DEV.test(dev) && !GEN_ROLE.test(role)) {
      title = role
      sub = dev
    } else {
      title = dev
      sub = role
    }
  }
  const virt = VIRTUAL.test(raw)
  if (virt) sub = txt().virtualOf(sub)
  let words = title.split(/\s+/).filter((x) => !FILL.test(x))
  if (words.length >= 2 && BRAND.test(words[0]) && /[:\d]/.test(words[1])) words = words.slice(1) // "Logitech G733" → "G733"
  const short = (words.length ? words : title.split(/\s+/)).slice(0, 2).join(' ')
  const vend = sub.match(/\b(AMD|NVIDIA|Realtek|Intel|Logitech|Elgato|Steam|Oculus)\b/i)?.[0]
  const subS = virt
    ? txt().virtual
    : /speakerphone/i.test(sub)
      ? txt().speakerphone
      : GEN_DEV.test(sub) && vend
        ? /usb/i.test(sub)
          ? txt().usbOf(vend)
          : vend
        : sub.split(/\s+/).slice(0, 2).join(' ')
  return { title, sub, subS, short, glyph: outGlyph(raw) }
}

/** Make the short names unique among `list` (in place): a clash falls back to the title's last word. */
export function outShort<T extends Pick<OutName, 'short' | 'title'>>(list: T[]): T[] {
  const seen: Record<string, number> = {}
  for (const d of list) seen[d.short] = (seen[d.short] ?? 0) + 1
  for (const d of list) if (seen[d.short] > 1) d.short = d.title.split(/\s+/).pop() as string
  return list
}
