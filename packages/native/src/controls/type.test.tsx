// Each weight is a font of its own on a device, so the family name has to say the weight the design asks for.
import { fireEvent, render, screen } from '@testing-library/react'
import { getTheme } from '@unspoken/vessel-ui-core'
import { expect, it } from 'vitest'
import { mono, ui } from './base'
import { Chip } from './chip'
import { Select } from './select'
import { Dialog } from './dialog'
import { Menu } from './menu'

const t = getTheme('palenight', 'dark')
const family = (text: string) => getComputedStyle(screen.getByText(text)).fontFamily

it('ui() and mono() name a family of exactly the weight asked for', () => {
  for (const w of [400, 500, 600, 700, 800] as const) expect(ui(w).fontFamily).toMatch(new RegExp(`^Onest_${w}`))
  for (const w of [400, 500, 600, 700] as const) expect(mono(w).fontFamily).toMatch(new RegExp(`^GeistMono_${w}`))
})

it('a dialog title is 800; menu rows and their shortcuts are 500, the dangerous one 600', () => {
  render(
    <>
      <Dialog open t={t} title="Delete it?" confirmLabel="Delete" />
      <Menu
        t={t}
        items={[
          { label: 'Rename', shortcut: 'F2' },
          { label: 'Erase', shortcut: 'Del', danger: true },
        ]}
      />
    </>,
  )
  expect(family('Delete it?')).toContain('Onest_800ExtraBold')
  expect([family('Rename'), family('F2')]).toEqual(['Onest_500Medium', 'GeistMono_500Medium'])
  expect([family('Erase'), family('Del')]).toEqual(['Onest_600SemiBold', 'GeistMono_600SemiBold'])
})

it('a select value is regular, chosen or not; its rows are 500 with a 500 hint', () => {
  const options = [{ value: 'a', label: 'Alpha', hint: 'Ctrl A' }]
  const { rerender } = render(<Select t={t} value="" options={options} placeholder="Pick one" onChange={() => {}} />)
  expect(family('Pick one')).toBe('Onest_400Regular')
  fireEvent.click(screen.getByText('Pick one'))
  expect([family('Alpha'), family('Ctrl A')]).toEqual(['Onest_500Medium', 'GeistMono_500Medium'])
  fireEvent.click(screen.getByText('Pick one'))
  rerender(<Select t={t} value="a" options={options} placeholder="Pick one" onChange={() => {}} />)
  expect(family('Alpha')).toBe('Onest_400Regular')
})

it('a chip count is 600', () => {
  render(<Chip t={t} label="Work" count={9} />)
  expect(family('9')).toBe('GeistMono_600SemiBold')
})
