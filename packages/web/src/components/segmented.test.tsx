import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Segmented } from './segmented'

it('the track is the lower one only when every option is an icon alone', () => {
  const icons = [
    { value: 'a', icon: 'view_list', title: 'List' },
    { value: 'b', icon: 'view_agenda', title: 'Agenda' },
  ]
  const { rerender } = render(<Segmented options={icons} defaultValue="a" />)
  const track = screen.getByRole('radiogroup')
  expect(track.hasAttribute('data-icon-only')).toBe(true)
  rerender(<Segmented options={[...icons, { value: 'c', label: 'All' }]} defaultValue="a" />)
  expect(track.hasAttribute('data-icon-only')).toBe(false)
})
