import { describe, expect, it } from 'vitest'
import { outGlyph, outName, outShort } from './waveOutName'

// The user's real outputs (2026-11), as Wave Link names them.
describe('outName', () => {
  it('reads the real devices the canon way', () => {
    expect(outName('2- Elgato Wave:XLR')).toEqual({
      title: 'Elgato Wave:XLR',
      sub: 'Wave device',
      subS: 'Wave device',
      short: 'Wave:XLR',
      glyph: 'graphic_eq',
    })
    expect(outName('Speakers (2- Logitech G733 Gaming Headset)')).toEqual({
      title: 'Logitech G733 Gaming Headset',
      sub: 'Speakers',
      subS: 'Speakers',
      short: 'G733',
      glyph: 'headset_mic',
    })
    expect(outName('Speakers (Steam Streaming Microphone)')).toMatchObject({
      title: 'Steam Streaming Microphone',
      sub: 'Virtual · Speakers',
      subS: 'Virtual',
      short: 'Steam Streaming',
      glyph: 'cable',
    })
    expect(outName('1 - OMEN 27i IPS (AMD High Definition Audio Device)')).toEqual({
      title: 'OMEN 27i IPS',
      sub: 'AMD High Definition Audio',
      subS: 'AMD',
      short: 'OMEN 27i',
      glyph: 'desktop_windows',
    })
    expect(outName('SPDIF Interface (Realtek USB2.0 Audio)')).toMatchObject({
      title: 'SPDIF Interface',
      sub: 'Realtek USB2.0 Audio',
      subS: 'Realtek USB',
      short: 'SPDIF',
      glyph: 'settings_input_component',
    })
    expect(outName('Echo Cancelling Speakerphone (Logi Dock)')).toMatchObject({
      title: 'Logi Dock',
      sub: 'Echo Cancelling Speakerphone',
      subS: 'Speakerphone',
      short: 'Logi Dock',
      glyph: 'speaker_phone',
    })
  })

  it('falls back sensibly', () => {
    expect(outName('Main output')).toMatchObject({ title: 'Main output', sub: '', subS: '', short: 'Main output' })
    expect(outName('Gaming Headset')).toMatchObject({ short: 'Gaming Headset' }) // all filler → the title's own words
    expect(outName('Line Out (Generic Thing)')).toMatchObject({ title: 'Generic Thing', subS: 'Line Out' })
    expect(outName('Digital Output (NVIDIA High Definition Audio)')).toMatchObject({
      title: 'NVIDIA High Definition Audio',
      subS: 'Digital Output',
    })
    expect(outName('Monitor (Intel Display Audio)')).toMatchObject({ title: 'Intel Display Audio', subS: 'Monitor' })
    expect(outName('Line In (Realtek High Definition Audio)')).toMatchObject({ title: 'Line In', subS: 'Realtek' })
  })
})

describe('outGlyph', () => {
  it('guesses from the name', () => {
    expect(outGlyph('AirPods Pro')).toBe('earbuds')
    expect(outGlyph('Headphones (Sennheiser HD 600)')).toBe('headphones')
    expect(outGlyph('Speakers (Edifier)')).toBe('speaker')
    expect(outGlyph('VB-Audio Point')).toBe('cable')
  })
})

describe('outShort', () => {
  it('keeps short names unique among the offered', () => {
    const l = outShort([
      outName('Speakers (Steam Streaming Microphone)'),
      outName('Speakers (Steam Streaming Speakers)'),
      outName('2- Elgato Wave:XLR'),
    ])
    expect(l.map((d) => d.short)).toEqual(['Microphone', 'Speakers', 'Wave:XLR'])
  })
})
