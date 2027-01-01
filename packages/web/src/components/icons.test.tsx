// Which form of a glyph a component draws: outlined by default, filled for what is selected and for statuses.
import { ICON_PATHS } from '@unspoken/vessel-ui-core'
import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import '../all-icons'
import { Icon } from '../Icon'
import { Badge } from './badge'
import { Button, IconButton } from './buttons'
import { Check } from './check'
import { FloatingTabBar } from './floatbar'
import { IconGrid } from './icongrid'
import { ListRow } from './listrow'
import { Segmented } from './segmented'
import { Stepper } from './stepper'
import { Toast } from './toast'

const names = new Map(Object.entries(ICON_PATHS).map(([n, d]) => [d, n]))
const drawn = (ui: React.ReactElement) =>
  [...render(ui).container.querySelectorAll('svg path')].map((p) => names.get(p.getAttribute('d') ?? ''))
const options = [
  { value: 'home', label: 'Home', icon: 'home' },
  { value: 'mic', label: 'Mic', icon: 'mic' },
]

it('the selected tab, segment, icon cell and icon button are filled, the others outlined', () => {
  expect(drawn(<FloatingTabBar options={options} value="mic" onChange={() => {}} />)).toEqual(['home', 'mic_fill'])
  expect(drawn(<Segmented options={options} defaultValue="home" />)).toEqual(['home_fill', 'mic'])
  expect(drawn(<IconGrid icons={['bolt', 'star']} defaultValue="star" />)).toEqual(['bolt', 'star_fill'])
  expect(drawn(<IconButton icon="mic_off" title="Mute" selected />)).toEqual(['mic_off_fill'])
  expect(drawn(<IconButton icon="mic_off" title="Mute" />)).toEqual(['mic_off'])
})

it('statuses are filled, actions and rows outlined', () => {
  expect(drawn(<Badge icon="lock">Private</Badge>)).toEqual(['lock_fill'])
  expect(drawn(<Toast tone="warn" title="Low" />)).toEqual(['warning_fill'])
  expect(drawn(<Button icon="delete">Delete</Button>)).toEqual(['delete'])
  expect(drawn(<ListRow icon="folder" title="Files" chevron />)).toEqual(['folder', 'chevron_right'])
})

it('the marks of a checkbox and a stepper are bold', () => {
  expect(drawn(<Check on />)).toEqual(['check_bold'])
  expect(drawn(<Check mixed />)).toEqual(['remove_bold'])
  expect(drawn(<Stepper defaultValue={2} />)).toEqual(['remove_bold', 'add_bold'])
})

it('an icon can be an element: in the box of the icon, in its colour, hidden from screen readers', () => {
  const mine = <svg data-testid="mine" />
  const all = (
    <>
      <Button icon={mine} iconEnd={mine}>
        Go
      </Button>
      <IconButton icon={mine} title="Go" selected />
      <Badge icon={mine}>New</Badge>
      <Toast icon={mine} title="Low" />
      <ListRow icon={mine} title="Files" />
      <Segmented options={[{ value: 'a', icon: mine, title: 'A' }]} />
      <IconGrid icons={['bolt']} />
    </>
  )
  const { getAllByTestId, container } = render(all)
  const boxes = getAllByTestId('mine').map((svg) => svg.parentElement as HTMLElement)
  expect(boxes).toHaveLength(7)
  for (const box of boxes) {
    expect([box.tagName, box.classList.contains('vsl-icon'), box.getAttribute('aria-hidden')]).toEqual([
      'SPAN',
      true,
      'true',
    ])
  }
  expect(container.querySelector('.vsl-button > .vsl-button__icon > svg')).not.toBeNull()
  const named = render(<Icon name={mine} size={32} color="red" title="Launch" />).getByRole('img', { name: 'Launch' })
  expect([named.style.width, named.style.height, named.style.color]).toEqual(['32px', '32px', 'red'])
})
