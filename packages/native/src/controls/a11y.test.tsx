// What assistive technology is told: names, roles and states, per platform.
import { fireEvent, render, screen } from '@testing-library/react'
import { Platform } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { a11yProps } from './base'
import { FieldText } from './fields'
import { TextArea, TextField } from './inputs'
import { SearchBar } from './search'
import { Chip } from './chip'
import { ShortcutRecorder } from './shortcut'
import { Slider } from './slider'

describe('a11yProps', () => {
  const os = Platform.OS
  afterEach(() => {
    ;(Platform as { OS: string }).OS = os
  })
  const on = { role: 'togglebutton', state: { checked: true } } as const

  it('a phone gets its own roles and states', () => {
    ;(Platform as { OS: string }).OS = 'ios'
    expect(a11yProps(on)).toMatchObject({ accessibilityRole: 'togglebutton', 'aria-checked': true })
    expect(a11yProps({ state: { selected: true } })).toMatchObject({ 'aria-selected': true })
    expect(a11yProps({ current: true })).toMatchObject({ accessibilityRole: 'button', 'aria-selected': true })
  })

  it('a browser gets those of ARIA: a pressed button, a current page', () => {
    expect(a11yProps(on)).toMatchObject({ accessibilityRole: 'button', 'aria-pressed': true })
    expect(a11yProps(on)).not.toHaveProperty('aria-checked')
    expect(a11yProps({ state: { selected: false } })).toMatchObject({ 'aria-pressed': false })
    expect(a11yProps({ current: true })).toMatchObject({ 'aria-current': 'page' })
    expect(a11yProps({ current: false }, true)).toMatchObject({ 'aria-disabled': true })
    expect(a11yProps({ role: 'tab', state: { selected: true } })).toMatchObject({ 'aria-selected': true })
  })
})

it('controls without a visible label take a name', () => {
  const no = () => {}
  render(
    <>
      <TextField aria-label="[Đéļåý]" value="" onChange={no} />
      <TextArea aria-label="[Ŕéþļý]" value="" onChange={no} />
      <FieldText aria-label="[Åððŕéšš]" value="" />
      <FieldText placeholder="[Ƥåţĥ]" value="" />
      <Slider aria-label="[Ṽöļüɱé]" min={0} max={10} value={3} display="3" onChange={no} />
      <Slider min={0} max={10} value={3} display="3" onChange={no} />
    </>,
  )
  for (const name of ['[Đéļåý]', '[Ŕéþļý]', '[Åððŕéšš]', '[Ƥåţĥ]']) expect(screen.getByLabelText(name)).toBeTruthy()
  expect(screen.getAllByRole('slider').map((s) => s.getAttribute('aria-label'))).toEqual(['[Ṽöļüɱé]', 'Value'])
})

it('a chip that is on is a pressed button; a search box is a search landmark', () => {
  render(
    <>
      <Chip label="Raw" selected onClick={() => {}} />
      <SearchBar value="" placeholder="Find" onChange={() => {}} />
    </>,
  )
  expect(screen.getByRole('button', { name: 'Raw' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('search').querySelector('input')?.getAttribute('aria-label')).toBe('Find')
})

it('the buttons of a recorded shortcut stand in no other button, and are off with the recorder', () => {
  const onChange = vi.fn()
  const { rerender } = render(<ShortcutRecorder combo={['Ctrl', 'K']} onChange={onChange} />)
  const clear = () => screen.getByRole('button', { name: 'Clear' })
  expect(clear().parentElement?.closest('button, [role="button"]')).toBeNull()
  expect(screen.getByRole('group', { name: 'Ctrl+K' })).toBeTruthy()
  rerender(<ShortcutRecorder disabled combo={['Ctrl', 'K']} onChange={onChange} />)
  fireEvent.click(clear())
  expect(onChange).not.toHaveBeenCalled()
  rerender(<ShortcutRecorder combo={['Ctrl', 'K']} onChange={onChange} />)
  fireEvent.click(clear())
  expect(onChange).toHaveBeenCalledWith([])
})
