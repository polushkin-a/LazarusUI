import { describe, expect, it } from 'vitest'
import { sameFields } from './equal'

describe('sameFields', () => {
  it('compares one level, by value', () => {
    const item = { key: 'a', x: 1 }
    expect(sameFields(item, item)).toBe(true)
    expect(sameFields(item, { x: 1, key: 'a' })).toBe(true)
    expect(sameFields({ v: NaN }, { v: NaN })).toBe(true)
    expect(sameFields(item, { key: 'a', x: 2 })).toBe(false)
    expect(sameFields({ data: {} }, { data: {} })).toBe(false)
  })
  it('a field more, less or other is a difference', () => {
    expect(sameFields({ a: 1 }, { a: 1, b: 2 })).toBe(false)
    expect(sameFields({ a: 1, b: 2 }, { a: 1 })).toBe(false)
    expect(sameFields({ a: undefined }, { b: undefined })).toBe(false)
    // A field `b` only inherits is not one of its own.
    expect(sameFields({ constructor: Object }, { z: 1 })).toBe(false)
  })
})
