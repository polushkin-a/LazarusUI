// Which form of a glyph a component draws, as on the web: filled for what is selected and for statuses.
import { render } from '@testing-library/react'
import { getTheme, ICON_PATHS } from '@unspoken/vessel-ui-core'
import { Text } from 'react-native'
import { expect, it } from 'vitest'
import { layout } from '../../vite/layout'
import { Icon } from '../icons/Icon'
import { Button, IconButton } from './buttons'
import { Badge } from './feedback'
import { Check } from './check'
import { Note } from './fields'
import { IconGrid } from './icongrid'
import { FloatingTabBar } from './floatbar'
import { Stepper } from './stepper'
import { Segmented } from './nav'

const t = getTheme('palenight', 'dark')
const none = () => {}
const names = new Map(Object.entries(ICON_PATHS).map(([n, d]) => [d, n]))
const glyphs = (el: Element) => [...el.querySelectorAll('svg path')].map((p) => names.get(p.getAttribute('d') ?? ''))
const drawn = (ui: React.ReactElement) => glyphs(render(ui).container)
const options = [
  { value: 'home', label: 'Home', icon: 'home' },
  { value: 'mic', label: 'Mic', icon: 'mic' },
]

it('the selected tab, segment, icon cell and icon button are filled, the others outlined', () => {
  expect(drawn(<FloatingTabBar t={t} options={options} value="mic" onChange={none} />)).toEqual(['home', 'mic_fill'])
  expect(drawn(<Segmented t={t} options={options} value="home" onChange={none} />)).toEqual(['home_fill', 'mic'])
  const { container } = render(<IconGrid t={t} icons={['bolt', 'star']} value="star" onChange={none} />)
  layout(container.querySelector('[role="radiogroup"] > div') as HTMLElement, 320, 200) // it measures itself first
  expect(glyphs(container)).toEqual(['bolt', 'star_fill'])
  expect(drawn(<IconButton t={t} icon="mic_off" title="Mute" selected />)).toEqual(['mic_off_fill'])
  expect(drawn(<IconButton t={t} icon="mic-off" title="Mute" />)).toEqual(['mic_off'])
})

it('statuses are filled, actions outlined', () => {
  expect(
    drawn(
      <Badge t={t} icon="lock">
        Private
      </Badge>,
    ),
  ).toEqual(['lock_fill'])
  expect(
    drawn(
      <Note t={t} tone="warn">
        Low
      </Note>,
    ),
  ).toEqual(['warning_fill'])
  expect(
    drawn(
      <Button t={t} icon="delete">
        Delete
      </Button>,
    ),
  ).toEqual(['delete'])
})

it('the marks of a checkbox and a stepper are bold', () => {
  expect(drawn(<Check t={t} on />)).toEqual(['check_bold'])
  expect(drawn(<Stepper t={t} value={2} onChange={none} />)).toEqual(['remove_bold', 'add_bold'])
})

it('an icon can be an element, or a function that gets the size and the colour the component gives its own', () => {
  const Mine = (p: { size?: number; color?: string; filled?: boolean }) => (
    <Text testID="mine">{`${p.size} ${p.color} ${p.filled}`}</Text>
  )
  const draw = (p: { size: number; color: string; filled: boolean }) => <Mine {...p} />
  const { getAllByTestId } = render(
    <>
      <Button t={t} icon={<Mine size={1} />}>
        Go
      </Button>
      <Button t={t} icon={draw}>
        Go
      </Button>
      <IconButton t={t} icon={draw} title="Go" selected />
      <Icon name={draw} size={32} color="red" />
    </>,
  )
  expect(getAllByTestId('mine').map((m) => m.textContent)).toEqual([
    '1 undefined undefined',
    `18 ${t.onPrimary} false`,
    `18 ${t.onPc} true`,
    '32 red false',
  ])
})
