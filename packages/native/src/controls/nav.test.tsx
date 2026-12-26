import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Breadcrumbs } from './breadcrumbs'
import { Chip } from './chip'
import { ConnectedGroup, ScrollableTabs } from './groups'
import { Segmented, Tabs } from './nav'
import { RadioGroup } from './radio'
import { layout } from '../../vite/layout'

const name = (el: HTMLElement) => el.getAttribute('aria-label') ?? el.textContent

describe('Segmented', () => {
  const opts = [
    { value: 'a', label: 'Grid' },
    { value: 'b', icon: 'list', title: 'List' },
    { value: 'c', label: 'Off', disabled: true },
  ]
  it('one option is checked; a press picks another, never a disabled one', () => {
    const onChange = vi.fn()
    render(<Segmented options={opts} value="a" onChange={onChange} />)
    const radios = screen.getAllByRole('radio')
    expect(radios.map(name)).toEqual(['Grid', 'List', 'Off'])
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false'])
    fireEvent.click(radios[1])
    fireEvent.click(radios[2])
    expect(onChange.mock.calls).toEqual([['b']])
  })
  it('a disabled group takes no press', () => {
    const onChange = vi.fn()
    render(<Segmented options={opts} value="a" size={32} disabled onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('radio')[1])
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('Tabs', () => {
  it('the current tab is selected; a badge shows; a press switches', () => {
    const onChange = vi.fn()
    render(
      <Tabs
        options={[
          { value: 'all', label: 'All', badge: 3 },
          { value: 'new', label: 'New' },
          { value: 'old', label: 'Old', disabled: true },
        ]}
        value="all"
        onChange={onChange}
      />,
    )
    const tabs = screen.getAllByRole('tab')
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')
    expect(tabs[0].textContent).toContain('3')
    fireEvent.click(tabs[1])
    fireEvent.click(tabs[2])
    expect(onChange.mock.calls).toEqual([['new']])
  })
})

describe('Chip', () => {
  it('a selected chip with a count presses; a disabled one does not', () => {
    const onClick = vi.fn()
    render(
      <>
        <Chip label="Audio" icon="volume_up" count={4} selected onClick={onClick} />
        <Chip label="Video" disabled onClick={onClick} />
      </>,
    )
    const audio = screen.getByText('Audio').closest('[role]') as HTMLElement
    expect(audio.textContent).toContain('4')
    fireEvent.click(audio)
    fireEvent.click(screen.getByText('Video').closest('[role]') as HTMLElement)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('RadioGroup', () => {
  it('lists and cards: one checked, a press picks, a disabled row stays', () => {
    for (const cards of [false, true]) {
      const onChange = vi.fn()
      const { unmount } = render(
        <RadioGroup
          cards={cards}
          options={[
            { value: 'c', label: 'Celsius', sub: 'Metric' },
            { value: 'f', label: 'Fahrenheit' },
            { value: 'k', label: 'Kelvin', disabled: true },
          ]}
          value="c"
          onChange={onChange}
        />,
      )
      const radios = screen.getAllByRole('radio')
      expect(radios[0].getAttribute('aria-checked')).toBe('true')
      expect(radios[0].getAttribute('aria-label')).toBe('Celsius, Metric')
      fireEvent.click(radios[1])
      fireEvent.click(radios[2])
      expect(onChange.mock.calls).toEqual([['f']])
      unmount()
    }
  })
})

describe('ConnectedGroup', () => {
  it('picks one of the joined buttons', () => {
    const onChange = vi.fn()
    const opts = [
      { value: '1', label: 'One' },
      { value: '2', label: 'Two' },
      { value: '3', label: 'Three', disabled: true },
    ]
    const { rerender } = render(<ConnectedGroup options={opts} value="1" onChange={onChange} />)
    const r = screen.getAllByRole('radio')
    expect(r[0].getAttribute('aria-checked')).toBe('true')
    fireEvent.click(r[1])
    fireEvent.click(r[2])
    expect(onChange.mock.calls).toEqual([['2']])
    rerender(<ConnectedGroup options={opts} value="1" disabled onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('radio')[1])
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

describe('ScrollableTabs', () => {
  it('a tab per category; a press switches', () => {
    const onChange = vi.fn()
    render(
      <ScrollableTabs
        options={[
          { value: 'a', label: 'Audio' },
          { value: 'b', label: 'Bluetooth' },
          { value: 'c', label: 'Camera' },
        ]}
        value="a"
        onChange={onChange}
        labels={{ scrollBack: 'Back', scrollForward: 'More' }}
      />,
    )
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((x) => x.textContent)).toEqual(expect.arrayContaining(['Audio', 'Camera']))
    fireEvent.click(screen.getByText('Camera'))
    expect(onChange).toHaveBeenCalledWith('c')
  })
  it('an arrow stands to the edge of the track, framed in its colour', () => {
    const { container } = render(
      <ScrollableTabs
        options={[{ value: 'a', label: 'Audio' }]}
        style={{ backgroundColor: 'rgb(1, 2, 3)', borderRadius: 9 }}
      />,
    )
    const strip = container.querySelector('[role="tablist"] > div') as HTMLElement
    layout(strip, 100, 38)
    layout(strip.firstElementChild as HTMLElement, 300, 38)
    const arrow = getComputedStyle(screen.getByRole('button', { name: 'Scroll forward' }))
    expect([arrow.right, arrow.borderRightWidth, arrow.borderRightColor, arrow.borderTopRightRadius]).toEqual([
      '-1px',
      '4px',
      'rgba(1, 2, 3, 1.00)',
      '9px',
    ])
    // The fade over the tabs, in the same colour.
    expect(arrow.boxShadow).toBe('-8px 0px 6px rgba(1,2,3,1.00)')
  })
})

describe('Breadcrumbs', () => {
  it('back, the crumbs (the last is where you are) call back', () => {
    const onNavigate = vi.fn()
    const onBack = vi.fn()
    render(
      <Breadcrumbs
        path={['Home', 'Audio', 'Mixer']}
        onNavigate={onNavigate}
        onBack={onBack}
        labels={{ back: 'Go back' }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    expect(onBack).toHaveBeenCalled()
    fireEvent.click(screen.getByText('Home'))
    expect(onNavigate).toHaveBeenCalledWith(0)
    expect(screen.getByText('Mixer')).toBeTruthy()
  })
  it('collapsed: the middle folds away; without back the button is off', () => {
    const onBack = vi.fn()
    render(<Breadcrumbs path={['A', 'B', 'C', 'D']} collapse canBack={false} onBack={onBack} />)
    expect(screen.queryByText('B')).toBeNull()
    expect(screen.getByText('D')).toBeTruthy()
    const back = screen.getByRole('button', { name: 'Back' })
    fireEvent.click(back)
    expect([back.getAttribute('aria-disabled'), onBack.mock.calls]).toEqual(['true', []])
  })
})
