import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { getTheme } from '@lazarus-ui/native'
import { TileStateContext } from '@lazarus-ui/native'
import { ENTRIES } from './entries'
import { boxFor, defaultsOf, STRIP } from './schema'

const t = getTheme('palenight', 'dark')
/** A tile zone's own id, read out instead of a name (what a screen reader used to hear). */
const RAW =
  /^(mute(\.\d+)?|bigger-(tile|cells)|\d+|page(:\d+)?|v|mix|gain|lock|fx\.\d+|play|prev|next|back10|fwd10|track|vol|tap|join|more)$/

/** Every button and slider a tile draws, by what a screen reader calls it. */
function zones(el: HTMLElement) {
  return [...el.querySelectorAll<HTMLElement>('[role="button"], [role="slider"]')].map((z) => ({
    role: z.getAttribute('role'),
    name: (z.getAttribute('aria-label') ?? z.textContent ?? '').trim(),
    now: z.getAttribute('aria-valuenow'),
  }))
}

describe('tile zones for a screen reader', () => {
  it('every button and slider of every tile type, at every size, has a real name; every slider a value', () => {
    const bad: string[] = []
    for (const e of ENTRIES)
      for (const [w, h] of [e.size, ...STRIP]) {
        const cell = 74
        const box = boxFor(w, h, cell)
        const Tile = () => e.render({ t, box, cell, w, h, v: defaultsOf(e.fields) })
        for (const editing of [false, true]) {
          const r = render(
            <TileStateContext.Provider value={{ editing }}>
              <Tile />
            </TileStateContext.Provider>,
          )
          for (const z of zones(r.container)) {
            if (!z.name || RAW.test(z.name))
              bad.push(`${e.id} ${w}x${h}${editing ? ' edit' : ''}: ${z.role} "${z.name}"`)
            if (z.role === 'slider' && z.now === null) bad.push(`${e.id} ${w}x${h}: slider "${z.name}" has no value`)
          }
          r.unmount()
        }
      }
    expect([...new Set(bad)]).toEqual([])
  })
})
