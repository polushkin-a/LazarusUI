/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as engine from '.'
import { KINDS } from './tileSizing'
import { TILE_TEXT, tileText, txt, withText } from './text'

const SRC = join(__dirname, '..')
/** Every source file the package ships (no tests, no sample data, no dictionary). */
function sources(dir = SRC): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return f === 'samples' || f === 'words' ? [] : sources(p)
    return /\.tsx?$/.test(f) && !/\.test\./.test(f) && f !== 'text.ts' ? [p] : []
  })
}
/** Identifiers that look like words: kind names (shown through `kindNames`), React Native style keys, and a
 * playlist Spotify names itself (matched, never shown). */
const NOT_TEXT = new Set([
  ...Object.keys(TILE_TEXT.kindNames),
  'Top',
  'Right',
  'Bottom',
  'Left',
  'Vertical',
  'Horizontal',
  'Liked Songs',
])
const code = (line: string) => line.replace(/\s\/\/.*$/, '')

describe('the dictionary', () => {
  it('no source file holds user-facing words: every literal that reads as a phrase is in TILE_TEXT', () => {
    const found: string[] = []
    for (const f of sources()) {
      readFileSync(f, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          const s = line.trim()
          if (/^(\/\/|\*|\/\*|import |export \* from|export \{[^}]*\} from)/.test(s)) return
          const at = `${relative(SRC, f)}:${i + 1}`
          for (const m of code(line).matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) {
            const v = m[2]
            // A capitalised word, or two words: a phrase. Paths, CSS, ids, glyphs and templates of numbers are not.
            // Only the template's own words count, not its \${…} parts.
            const own = v.replace(/\$\{[^}]*\}/g, ' ')
            if (!/(^|[^A-Za-z])[A-Z][a-z]{2,}|(^|[^A-Za-z.])[a-z]{2,} [a-z]{2,}/.test(own)) continue
            if (
              /var\(|gradient|hsl|rgba|url\(|^\.\.?\/|^[a-z]+(:|\.)\$\{|Figtree|Onest|ease-in|^M\$|^lz|xMid|^top left$|^left bottom$/.test(
                v,
              )
            )
              continue
            if (NOT_TEXT.has(v)) continue
            found.push(`${at} ${v}`)
          }
          // JSX text between tags.
          if (f.endsWith('.tsx'))
            for (const m of code(line).matchAll(/>([^<>{}`]*[A-Za-z]{2,}[^<>{}`]*)</g))
              if (!/[=&|?:;(]|ReturnType/.test(m[1])) found.push(`${at} >${m[1]}<`)
        })
    }
    expect(found).toEqual([])
  })

  it('names every kind the blocked tile can name', () => {
    const kinds = [
      ...Object.values(KINDS),
      ...Object.values(engine).filter(
        (v): v is { name: string; layouts: unknown[] } =>
          typeof v === 'object' && v !== null && 'layouts' in v && typeof (v as { name?: unknown }).name === 'string',
      ),
    ]
    expect(kinds.length).toBeGreaterThan(KINDS ? Object.keys(KINDS).length : 0)
    for (const k of kinds) expect(TILE_TEXT.kindNames[k.name], k.name).toBeTruthy()
  })

  it("the blocked tile names its kind in the app's words", () => {
    const text = { kindNames: { 'Spotify Lyrics': 'Текст песни' }, needs: (k: string, n: string) => `${k}: нужно ${n}` }
    // Lyrics 2×2 at twice the text size has no layout: the tile says what it needs.
    const f = engine.frameTile(KINDS.lyrics, 120, 120, { cell: 52, scale: 2, text })
    expect(f.id).toBe('blocked')
    const said = JSON.stringify(f.nodes)
    expect(said).toContain('Текст песни: нужно')
    expect(said).not.toContain('Lyrics')
  })

  it('merges an app’s words over the defaults, a group key by key', () => {
    const tx = tileText({ connecting: 'Verbinden…', ctrl: { pause: 'Pausieren' }, status: { away: 'Weg' } })
    expect(tx.connecting).toBe('Verbinden…')
    expect(tx.ctrl.pause).toBe('Pausieren')
    expect(tx.ctrl.play_arrow).toBe(TILE_TEXT.ctrl.play_arrow)
    expect(tx.status).toEqual({ ...TILE_TEXT.status, away: 'Weg' })
    expect(tx.needs('Clock', '2×1')).toBe('Clock needs 2×1')
    expect(tileText()).toBe(TILE_TEXT)
    expect(tileText(undefined, tx)).toBe(tx)
    // over another dictionary, not the defaults
    expect(tileText({ removed: 'Weg' }, tx).connecting).toBe('Verbinden…')
    expect(tileText({ removed: undefined }).removed).toBe(TILE_TEXT.removed)
    expect(tileText({ levelMarks: ['a', 'b', 'c'] }).levelMarks).toEqual(['a', 'b', 'c'])
  })

  it('withText sets the words for one build and restores them, even when it throws', () => {
    const de = tileText({ connecting: 'Verbinden…' })
    expect(txt()).toBe(TILE_TEXT)
    expect(withText(de, () => withText(TILE_TEXT, () => txt().connecting) + txt().connecting)).toBe(
      'Connecting…Verbinden…',
    )
    expect(() =>
      withText(de, () => {
        throw new Error('x')
      }),
    ).toThrow('x')
    expect(txt()).toBe(TILE_TEXT)
  })

  it('the phrases build their values in', () => {
    const t = TILE_TEXT
    expect([t.balMic(5), t.balPc(3), t.notSupportedFor('Gain'), t.nextOut('A'), t.nowOn('B'), t.mixMuted('C')]).toEqual(
      ['Mic +5', 'PC +3', 'Gain · not supported by this device', '→ A', 'Now on B', 'C muted'],
    )
    expect([t.stepPct(5), t.pct(40), t.dbPlus(12), t.virtualOf('Out'), t.usbOf('AMD'), t.muteNamed('X')]).toEqual([
      'Step 5 %',
      '40 %',
      '+12 dB',
      'Virtual · Out',
      'AMD USB',
      'Mute X',
    ])
    expect([t.unmuteNamed('X'), t.hours(3), t.played('3 h'), t.lastPlayed('Yesterday'), t.lastPlayedAt('Mon')]).toEqual(
      ['Unmute X', '3 h', '3 h played', 'Last played yesterday', 'Last played · Mon'],
    )
    expect([t.session('1:00'), t.sessionOf('1:00', '3 h'), t.updatingAt('5 MB/s'), t.updatingPct(40)]).toEqual([
      'Session 1:00',
      'Session 1:00 · 3 h total',
      'Updating · 5 MB/s',
      'Updating · 40%',
    ])
    expect([
      t.notInstalled(4, true),
      t.notInstalled(4, false),
      t.steamClosedLong(true),
      t.steamClosedLong(false),
    ]).toEqual([
      'Not installed · 4 GB · tap to install',
      'Not installed · 4 GB',
      'Steam is closed · tap to start it',
      'Steam is closed',
    ])
    expect([t.inQueue(2, true), t.inQueue(2, false), t.ofTotal('3 GB'), t.patchOf('1 GB'), t.offlineAgo()]).toEqual([
      '+2 in queue',
      '+2',
      ' · 3 GB',
      ' · patch 1 GB',
      'Offline',
    ])
    expect([t.offlineAgo('2 h'), t.inGame('X'), t.onlineCount(3, 1), t.onlineCount(3, 0), t.rarestOf('Y')]).toEqual([
      'Offline · 2 h',
      'In X',
      '3 online · 1 in game',
      '3 online',
      'Rarest · Y',
    ])
    expect([t.cantFind('Oslo'), t.updated('14:05'), t.avg('7'), t.joinChannel('General'), t.voiceMixerOf('G')]).toEqual(
      ['Can’t find “Oslo”', 'Updated 14:05', 'avg 7', 'Join General', 'Voice mixer · G'],
    )
    expect(t.inChannel(4)).toBe('In channel · 4')
  })
})
