import { describe, expect, it } from 'vitest'
import { keyName, metaName, onApple } from './keys'

const press = (key: string, code: string, shiftKey = false, altKey = false) => ({ key, code, shiftKey, altKey })

describe('keyName', () => {
  it('names the key, not what Shift / Alt made of it', () => {
    expect(keyName(press('!', 'Digit1', true))).toBe('1')
    expect(keyName(press('˚', 'KeyK', false, true))).toBe('K')
    expect(keyName(press('K', 'KeyK', true))).toBe('K')
    expect(keyName(press('_', 'Minus', true))).toBe('_') // no letter or digit under it: the character
  })
  it('Alt / Option alone, and a dead key, name the key by its place', () => {
    expect(keyName(press('ß', 'KeyS', false, true))).toBe('S') // Option+S on a Mac
    expect(keyName(press('å', 'KeyA', false, true))).toBe('A')
    expect(keyName(press('Dead', 'KeyE', false, true))).toBe('E') // Option+E: a dead key
    expect(keyName({ ...press('я', 'KeyZ', false, true), ctrlKey: true })).toBe('Я') // Ctrl+Alt: the layout's letter
  })
  it('a letter is named as the layout writes it under Shift', () => {
    expect(keyName(press('Z', 'KeyW', true))).toBe('Z') // AZERTY: Shift+Z sits where QWERTY has W
    expect(keyName(press('z', 'KeyW'))).toBe('Z')
    expect(keyName(press('Я', 'KeyZ', true))).toBe('Я') // Russian
    expect(keyName(press('я', 'KeyZ'))).toBe('Я')
  })
  it('keeps a layout’s own character without Shift / Alt, and renames through the table', () => {
    expect(keyName(press('й', 'KeyQ'))).toBe('Й')
    expect(keyName(press(' ', 'Space'), { ' ': 'Space' })).toBe('SPACE')
    expect(keyName(press('ArrowUp', 'ArrowUp', true), { ArrowUp: '↑' })).toBe('↑')
    expect(keyName(press('F2', 'F2'))).toBe('F2')
  })
})

it('onApple: where Ctrl + click is a right click', () => {
  expect(['MacIntel', 'iPhone', 'Win32', 'Linux x86_64', undefined].map(onApple)).toEqual([
    true,
    true,
    false,
    false,
    false,
  ])
})

it('metaName: what the platform calls its Meta key', () => {
  expect(['MacIntel', 'iPad', 'Win32', 'Linux x86_64'].map(metaName)).toEqual(['Cmd', 'Cmd', 'Win', 'Meta'])
  expect(metaName()).toBe('Meta')
})
