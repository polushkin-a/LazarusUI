import { expect, it } from 'vitest'
import { initials } from './initials'

it.each([
  ['Ada Lovelace', 'AL'],
  ['Ada King Lovelace', 'AL'],
  ['  ada  ', 'A'],
  ['жанна д’Арк', 'ЖД'],
  ['"Ada" (Lovelace)', 'AL'],
  ['𝒜da 🚀', '𝒜🚀'],
  ['Ada —', 'A—'],
  ['Ada -', 'A'],
  ['e\u0301mile', '\u00c9'],
  ['', ''],
  [' - ', ''],
])('initials(%j) is %j', (name, out) => {
  expect(initials(name)).toBe(out)
})
