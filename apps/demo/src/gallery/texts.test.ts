import { TILE_TEXT, tileText } from '@lazarus-ui/tiles/engine'
import { describe, expect, it } from 'vitest'
import { PSEUDO, pseudoOf, RU, TEXT_MODES, textFor } from './texts'

describe('gallery text modes', () => {
  it('brackets every word: strings, lists, groups, phrases; leaves other values', () => {
    expect(pseudoOf('Mute')).toBe('[Mute]')
    expect(pseudoOf(['a', 'b'])).toEqual(['[a]', '[b]'])
    expect(pseudoOf({ on: 'On', deep: { off: 'Off' } })).toEqual({ on: '[On]', deep: { off: '[Off]' } })
    expect(pseudoOf((n: number) => `${n} new`)(3)).toBe('[3 new]')
    const many = pseudoOf((n: number) => [n, n])
    expect(many(2)).toEqual([2, 2])
    expect(pseudoOf(4)).toBe(4)
    expect(pseudoOf(null)).toBe(null)
  })

  it('the pseudo dictionary has every key, each word bracketed', () => {
    expect(Object.keys(PSEUDO).sort()).toEqual(Object.keys(TILE_TEXT).sort())
    expect(PSEUDO.tooSmall).toBe(`[${TILE_TEXT.tooSmall}]`)
    expect(PSEUDO.status.online).toBe(`[${TILE_TEXT.status.online}]`)
    expect(PSEUDO.feedNew(2)).toBe(`[${TILE_TEXT.feedNew(2)}]`)
    expect(PSEUDO.levelMarks).toEqual(TILE_TEXT.levelMarks.map((m) => `[${m}]`))
  })

  it('the Russian demo text overrides part of the dictionary; the rest stays English', () => {
    for (const k of Object.keys(RU)) expect(TILE_TEXT).toHaveProperty(k)
    const tx = tileText(RU)
    expect(tx.nothingPlaying).toBe('Ничего не играет')
    expect(tx.status.online).toBe('В сети')
    expect(tx.status.busy).toBe(TILE_TEXT.status.busy)
    expect(tx.cond.storm).toBe(TILE_TEXT.cond.storm)
    expect(tx.mute).toBe(TILE_TEXT.mute)
    expect(tx.feedNew(5)).toBe('5 новых')
    expect(tx.moreN(3)).toBe('ещё 3')
    expect(tx.joinChannel('General')).toBe('Войти в General')
    expect(tx.needs('Mixer', '3×1')).toBe('Mixer: нужно 3×1')
    expect(tx.needsOnly('3×1')).toBe('Нужно 3×1')
    expect(tx.onlineN(4)).toBe('4 в сети')
    expect(tx.speaking(['Sasha'], false)).toBe('Sasha говорит')
    expect(tx.speaking(['Вы'], true)).toBe('Вы говорите')
    expect(tx.speaking(['A', 'B'], false)).toBe('Говорят: 2')
  })

  it('maps each mode to its words: none for English', () => {
    expect(TEXT_MODES).toEqual(['English', 'Русский', 'Pseudo'])
    expect(textFor('English')).toBeNull()
    expect(textFor('Русский')).toBe(RU)
    expect(textFor('Pseudo')).toBe(PSEUDO)
  })
})
