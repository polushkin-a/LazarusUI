import { fireEvent, render, screen } from '@testing-library/react'
import { createRef, useLayoutEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './components/buttons'
import { Dialog } from './components/dialog'
import { Grid, Row, Stack, Text, View } from './components/layout'
import { Select } from './components/select'
import { TextField } from './components/textfield'
import { Toggle } from './components/toggle'
import { Icon } from './Icon'
import { cx, layoutStyle, rootProps, toCss } from './system'
import { knobVars, ThemeScope, useThemeVars } from './theme'
import { createTheme } from '@unspoken/vessel-ui-core'

describe('system helpers', () => {
  it('numbers are px, strings pass through', () => {
    expect(toCss(12)).toBe('12px')
    expect(toCss('50%')).toBe('50%')
    expect(toCss(undefined)).toBeUndefined()
    expect(toCss(null)).toBeUndefined()
  })

  it('layout props become inline style, unset ones stay out', () => {
    expect(
      layoutStyle({ width: '100%', minHeight: 40, grow: true, shrink: false, basis: 0, margin: '0 auto' }),
    ).toEqual({
      width: '100%',
      minHeight: '40px',
      flexGrow: 1,
      flexShrink: 0,
      flexBasis: '0px',
      margin: '0 auto',
    })
    expect(layoutStyle({ grow: 2, shrink: 3 })).toEqual({ flexGrow: 2, flexShrink: 3 })
    expect(layoutStyle({})).toEqual({})
  })

  it('rootProps adds the stable class and lets the caller style win over the base', () => {
    const r = rootProps(
      'vsl-X',
      { className: 'mine', style: { color: 'red' }, width: 10, id: 'a' },
      { color: 'blue', top: 0 },
    )
    expect(r.className).toBe('vsl-X mine')
    expect(r.style).toEqual({ color: 'red', top: 0, width: '10px' })
    expect(r.rest).toEqual({ id: 'a' })
    expect(rootProps('vsl-Y', {}).style).toBeUndefined()
    expect(cx('a', false, null, 'b')).toBe('a b')
  })

  it('knobs become the global CSS variables', () => {
    expect(
      knobVars({ scale: 0.9, fontScale: 1.1, radiusScale: 0, fontFamily: 'Inter', monoFamily: 'JetBrains Mono' }),
    ).toEqual({
      '--vsl-scale': '0.9',
      '--vsl-font-scale': '1.1',
      '--vsl-radius-scale': '0',
      '--vsl-font-ui': 'Inter',
      '--vsl-font-mono': 'JetBrains Mono',
    })
  })
})

describe('every component is open for customization', () => {
  it('Button: className, style, layout props, native attributes and ref reach the <button>', () => {
    const ref = createRef<HTMLButtonElement>()
    const onClick = vi.fn()
    render(
      <Button
        ref={ref}
        className="cta"
        style={{ letterSpacing: 1 }}
        width={200}
        data-testid="b"
        aria-label="Go"
        onClick={onClick}
      >
        Go
      </Button>,
    )
    const b = screen.getByTestId('b')
    expect(ref.current).toBe(b)
    expect(b.className).toContain('vsl-button')
    expect(b.className).toContain('cta')
    expect(b.style.width).toBe('200px')
    expect(b.getAttribute('aria-label')).toBe('Go')
    fireEvent.click(b)
    expect(onClick.mock.calls[0][0].type).toBe('click')
  })

  it('Button: colour roles, custom colours, radius and font size', () => {
    render(
      <>
        <Button data-testid="ok" color="ok" radius={4} fontSize="1rem">
          A
        </Button>
        <Button data-testid="hex" variant="outlined" color="#ff0000">
          B
        </Button>
        <Button data-testid="busy" loading iconEnd="check">
          C
        </Button>
      </>,
    )
    const ok = screen.getByTestId('ok')
    expect(ok.style.getPropertyValue('--vsl-button-bg')).toBe('var(--vsl-ok)')
    expect(ok.style.getPropertyValue('--vsl-button-radius')).toBe('4px')
    expect(ok.style.getPropertyValue('--vsl-button-font-size')).toBe('1rem')
    expect(screen.getByTestId('hex').style.getPropertyValue('--vsl-button-fg')).toBe('#ff0000')
    expect(screen.getByTestId('busy').getAttribute('aria-busy')).toBe('true')
  })

  it('Icon: any CSS size; titled icons are images, others are hidden', () => {
    const { container } = render(
      <>
        <Icon name="check" size="1em" />
        <Icon name="check" title="Done" />
      </>,
    )
    const [a, b] = container.querySelectorAll('svg')
    expect(a.style.width).toBe('1em')
    expect(a.getAttribute('aria-hidden')).toBe('true')
    expect(b.getAttribute('role')).toBe('img')
    expect(b.getAttribute('aria-label')).toBe('Done')
  })
})

describe('controlled or uncontrolled', () => {
  it('TextField keeps its own text without `value`; inputProps reach the <input>', () => {
    const onChange = vi.fn()
    const ref = createRef<HTMLInputElement>()
    render(
      <TextField
        label="Name"
        defaultValue="Al"
        onChange={onChange}
        inputRef={ref}
        inputProps={{ autoComplete: 'off' }}
      />,
    )
    const input = screen.getByDisplayValue('Al') as HTMLInputElement
    expect(ref.current).toBe(input)
    expect(input.getAttribute('autocomplete')).toBe('off')
    fireEvent.change(input, { target: { value: 'Ann' } })
    expect(onChange).toHaveBeenCalledWith('Ann')
    expect(input.value).toBe('Ann')
  })

  it('Toggle works uncontrolled; it is a native button, so the keyboard comes with it', () => {
    const onChange = vi.fn()
    render(<Toggle label="Wi-Fi" onChange={onChange} />)
    const sw = screen.getByRole('switch', { name: 'Wi-Fi' })
    expect(sw.tagName).toBe('BUTTON')
    fireEvent.click(sw)
    expect(sw.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(sw)
    expect(onChange).toHaveBeenLastCalledWith(false)
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})

describe('keyboard & a11y', () => {
  const options = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
  ]
  it('Select: a real button opens a listbox; Esc closes; Enter on an option picks it', () => {
    const onChange = vi.fn()
    render(<Select label="Letter" options={options} placeholder="Pick" onChange={onChange} floating />)
    // The name reads the label, then the value — as a native <select> does.
    const head = screen.getByRole('button', { name: 'Letter Pick' })
    expect(head.getAttribute('aria-haspopup')).toBe('listbox')
    fireEvent.keyDown(head, { key: 'ArrowDown' })
    expect(screen.getByRole('listbox')).toBeTruthy()
    fireEvent.keyDown(head, { key: 'ArrowDown' })
    fireEvent.keyDown(head, { key: 'ArrowUp' })
    fireEvent.keyDown(head, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    fireEvent.click(head)
    fireEvent.keyDown(screen.getByRole('option', { name: 'Beta' }), { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('b')
    expect(screen.getByText('Beta')).toBeTruthy()
    fireEvent.click(head)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('Dialog: a labelled modal dialog; Esc cancels', () => {
    const onCancel = vi.fn()
    render(<Dialog open tone="crit" title="Delete?" text="Gone for good" onClose={onCancel} onConfirm={() => {}} />)
    // A destructive confirm is an alertdialog (a native <dialog>, so modality comes from showModal()).
    const d = screen.getByRole('alertdialog', { name: 'Delete?' })
    expect(d.tagName).toBe('DIALOG')
    expect(d.getAttribute('aria-describedby')).toBeTruthy()
    // Esc on a modal <dialog> fires `cancel`.
    fireEvent(d, new Event('cancel', { cancelable: true }))
    expect(onCancel).toHaveBeenCalled()
  })
})

describe('layout & typography primitives', () => {
  it('View / Stack / Row / Grid map props to CSS', () => {
    render(
      <View data-testid="v" as="section" padding={8} bg="s2" color="red" radius="4px" display="block">
        <Stack data-testid="s" gap="1rem" align="center" justify="space-between" wrap inline />
        <Row data-testid="r" gap={0} wrap={false} bg="#123456" radius={6} />
        <Grid data-testid="g" columns={3} gap={4} />
        <Grid data-testid="g2" minColumnWidth={120} />
        <Grid data-testid="g3" columns="200px 1fr" />
      </View>,
    )
    const v = screen.getByTestId('v')
    expect(v.tagName).toBe('SECTION')
    expect(v.style.background).toBe('var(--vsl-s2)')
    expect(v.style.borderRadius).toBe('4px')
    const s = screen.getByTestId('s')
    expect(s.hasAttribute('data-inline')).toBe(true)
    expect(s.style.gap).toBe('1rem')
    expect(s.style.flexWrap).toBe('wrap')
    expect(screen.getByTestId('r').style.flexDirection).toBe('row')
    expect(screen.getByTestId('g').style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))')
    expect(screen.getByTestId('g2').style.gridTemplateColumns).toContain('auto-fill')
    expect(screen.getByTestId('g3').style.gridTemplateColumns).toBe('200px 1fr')
  })

  it('Text: variant defaults, every override, truncation', () => {
    render(
      <>
        <Text variant="title">Title</Text>
        <Text data-testid="t" variant="overline" color="crit" size="2rem" weight={300} mono align="center" truncate>
          Over
        </Text>
        <Text data-testid="c" size={20} color="#00ff00" truncate={2}>
          Clamp
        </Text>
      </>,
    )
    expect(screen.getByText('Title').tagName).toBe('H3')
    const t = screen.getByTestId('t')
    expect(t.style.fontSize).toBe('2rem')
    expect(t.getAttribute('data-color')).toBe('crit')
    expect(t.getAttribute('data-variant')).toBe('overline')
    expect(t.getAttribute('data-mono')).toBe('true')
    expect(t.hasAttribute('data-truncate')).toBe(true)
    expect(screen.getByTestId('c').style.color).toBe('#00ff00')
  })

  it('ThemeScope paints a subtree with a custom theme and knobs', () => {
    const t = createTheme({ seed: { h: 150 } })
    render(
      <ThemeScope data-testid="scope" theme={t} scale={0.8} as="section">
        x
      </ThemeScope>,
    )
    const el = screen.getByTestId('scope')
    expect(el.style.getPropertyValue('--vsl-primary')).toBe(t.primary)
    expect(el.style.getPropertyValue('--vsl-scale')).toBe('0.8')
    expect(el.hasAttribute('data-paint')).toBe(true)
  })
})

describe('refs and theme timing', () => {
  it('a React 19 callback ref gets its own cleanup on detach, not a null call', () => {
    const seen: (HTMLElement | null)[] = []
    const cleanup = vi.fn()
    const ref = (el: HTMLDivElement | null) => {
      seen.push(el)
      return cleanup
    }
    const obj = createRef<HTMLDivElement>()
    const { unmount } = render(<Select ref={ref} options={[{ value: 'a', label: 'A' }]} />)
    const { unmount: unmount2 } = render(<Select ref={obj} options={[{ value: 'a', label: 'A' }]} />)
    expect(seen).toHaveLength(1)
    expect(seen[0]).toBeInstanceOf(HTMLElement)
    unmount()
    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(seen).toHaveLength(1) // never called with null
    expect(obj.current).toBeInstanceOf(HTMLElement)
    unmount2()
    expect(obj.current).toBeNull()
  })

  it('a plain callback ref still gets null on detach', () => {
    const ref = vi.fn()
    const { unmount } = render(<Select ref={ref} options={[{ value: 'a', label: 'A' }]} />)
    unmount()
    expect(ref).toHaveBeenLastCalledWith(null)
  })

  it('useThemeVars puts the vars on <html> before paint (a later layout effect already sees them)', () => {
    const t = createTheme({ seed: { h: 150 } })
    let read = ''
    function Themed() {
      useThemeVars(t)
      return null
    }
    function Reader() {
      useLayoutEffect(() => {
        read = document.documentElement.style.getPropertyValue('--vsl-primary')
      }, [])
      return null
    }
    const { unmount } = render(
      <>
        <Themed />
        <Reader />
      </>,
    )
    expect(read).toBe(t.primary)
    unmount()
    expect(document.documentElement.style.getPropertyValue('--vsl-primary')).toBe('')
  })
})
