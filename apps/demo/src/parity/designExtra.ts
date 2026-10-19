// Design specimens that are NOT on "Ref - Components" — captured from the rendered canon pages (the runtime's
// output, so bindings are resolved) and kept as-is: "PC - Widget Settings" (tile-settings fields) and
// "PC - Home" (the page strip). Variants the canon builds with its own helpers are produced the same way here
// (`note()` mirrors Widget Settings' note(icon, text, tone); the strip's drop target mirrors PC - Home's `hot`).
const SYM = '&quot;Material Symbols Rounded&quot;'
const MONO = '&quot;Geist Mono&quot;, monospace'

const label = (text: string, kind: string) =>
  `<div style="display: flex; align-items: center; gap: 6px;"><span style="font-size: 12.5px; font-weight: 700; color: var(--on-var);">${text}</span><span style="margin-left: auto; font-family: ${MONO}; font-size: 10.5px; color: var(--on-var);">${kind}</span></div>`

const FIELD_TEXT = `<div style="display: flex; flex-direction: column; gap: 8px;">${label('Tile name', 'text')}<div style="height: 44px; box-sizing: border-box; border-radius: 14px; background: var(--s2); display: flex; align-items: center; padding: 0px 14px; transition: background-color 150ms var(--fx),box-shadow 150ms var(--fx);"><input placeholder="Shown on the phone" value="Save all" style="flex: 1 1 0%; min-width: 0px; border: 0px; outline: 0px; background: transparent; color: var(--on); font: 500 14px Onest, sans-serif;"></div></div>`

const box = (on: 'all' | 'some' | 'none') =>
  `<div style="width: 22px; height: 22px; flex: 0 0 auto; border-radius: 6px; background: ${on === 'none' ? 'transparent' : 'var(--primary)'}; box-shadow: ${on === 'none' ? 'inset 0 0 0 2px var(--on-var)' : 'none'}; display: grid; place-items: center; transition: border-radius 360ms var(--sp-fast);"><span style="font-family: ${SYM}; font-size: 16px; color: var(--on-primary); font-variation-settings: &quot;wght&quot; 700;">${on === 'all' ? 'check' : on === 'some' ? 'remove' : ''}</span></div>`
const item = (on: boolean, name: string, sub: string, inUse = false) =>
  `<div style="min-height: 52px; display: flex; align-items: center; gap: 12px; padding: 0px 14px; cursor: pointer;">${box(on ? 'all' : 'none')}<div style="flex: 1 1 0%; min-width: 0px;"><div style="font-size: 14px; font-weight: 600;">${name}</div><div style="font-size: 11.5px; color: var(--on-var);">${sub}</div></div>${inUse ? '<span style="font-size: 11px; font-weight: 700; color: var(--ok); background: var(--ok-c); padding: 2px 8px; border-radius: 8px;">In use</span>' : ''}</div>`

const MULTI = `<div style="display: flex; flex-direction: column; gap: 8px;">${label('Devices in the cycle', 'multiselect')}<div style="border-radius: 16px; background: var(--s2); padding: 4px 0px;"><div style="height: 44px; display: flex; align-items: center; gap: 12px; padding: 0px 14px; cursor: pointer; box-shadow: inset 0 -1px 0 var(--outline);">${box('some')}<span style="font-size: 14px; font-weight: 700;">Select all</span><span style="margin-left: auto; font-family: ${MONO}; font-size: 12px; color: var(--on-var);">2 of 3</span></div>${item(true, 'Arctis Nova Pro', 'USB · headset', true)}${item(true, 'Speakers · Realtek', 'Onboard audio')}${item(false, 'LG UltraGear', 'HDMI · monitor')}</div></div>`

/** Widget Settings' note(icon, text, tone): --s2 / --on-var by default, the tone's container + colour otherwise. */
const note = (icon: string, text: string, tone?: 'warn' | 'ok') =>
  `<div style="display: flex; gap: 8px; align-items: flex-start; padding: 10px 12px; border-radius: 14px; background: ${tone ? `var(--${tone}-c)` : 'var(--s2)'}; color: ${tone ? `var(--${tone})` : 'var(--on-var)'}; font-size: 12.5px; line-height: 1.45;"><span style="font-family: ${SYM}; font-size: 17px;">${icon}</span><span>${text}</span></div>`

const NOTES = `<div style="display: flex; flex-direction: column; gap: 10px;">${note('lock', 'Credentials stay on this PC. They are not synced to the phone or sent anywhere except Spotify’s own sign-in. The phone only receives the track info.')}${note('warning', 'Choose at least two devices, otherwise tapping the tile does nothing.', 'warn')}${note('check_circle', 'Connected to Spotify. Now Playing shows the track playing on this PC.', 'ok')}</div>`

/** PC - Home page strip: page i is current (pc + ring) or the drop target (`hot`, --primary) or plain (--s2). */
const strip = (current: number, hot?: number) => {
  const card = (i: number, title: string) => {
    const on = i === current
    const isHot = i === hot
    const bg = isHot ? 'var(--primary)' : on ? 'var(--pc)' : 'var(--s2)'
    const fg = isHot ? 'var(--on-primary)' : on ? 'var(--on-pc)' : 'var(--on-var)'
    return `<div title="${title}" style="width: 34px; height: 52px; border-radius: 12px; background: ${bg}; box-shadow: ${on ? '0 0 0 2px var(--primary)' : 'none'}; padding: 5px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; cursor: pointer; transition: box-shadow 230ms var(--fx),background-color 230ms var(--fx),transform 360ms var(--sp-fast);"><span style="font-family: ${MONO}; font-size: 11px; font-weight: 700; color: ${fg};">${i + 1}</span></div>`
  }
  return `<div style="height: 64px; padding: 6px; border-radius: 24px; background: var(--s1); display: inline-flex; align-items: center; gap: 6px;">${card(0, 'Main')}${card(1, 'Discord')}${card(2, 'Stream')}<div style="width: 34px; height: 52px; border-radius: 12px; box-shadow: inset 0 0 0 1.5px var(--outline); display: grid; place-items: center; color: var(--on-var); cursor: pointer;"><span style="font-family: ${SYM}; font-size: 20px;">add</span></div></div>`
}
const caption = (t: string) =>
  `<span style="font-family: ${MONO}; font-size: 11.5px; color: var(--on-var); line-height: 1.35;">${t}</span>`

export const EXTRA_HTML: Record<string, { src: string; html: string }> = {
  fieldText: { src: 'PC - Widget Settings', html: FIELD_TEXT },
  multi: { src: 'PC - Widget Settings', html: MULTI },
  note: { src: 'PC - Widget Settings', html: NOTES },
  pageStrip: {
    src: 'PC - Home',
    html: `<div style="display: flex; flex-wrap: wrap; gap: 22px 26px;"><div style="display: flex; flex-direction: column; gap: 9px;">${strip(0)}${caption('current page')}</div><div style="display: flex; flex-direction: column; gap: 9px;">${strip(0, 1)}${caption('drop target while dragging')}</div></div>`,
  },
}
