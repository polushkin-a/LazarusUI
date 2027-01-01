// The line around a field at rest, and the thicker one of its focus: what is inside must not move between them.
import { fireEvent, render, screen } from '@testing-library/react'
import { contrastRatio, getTheme } from '@unspoken/vessel-ui-core'
import type { ReactElement } from 'react'
import { expect, it } from 'vitest'
import * as v from '../index'

const t = getTheme('palenight', 'dark')
const no = () => {}

/** Border and padding of the framed box around `el`. */
function frame(el: HTMLElement) {
  let at: HTMLElement | null = el
  while (at && !Number.parseFloat(getComputedStyle(at).borderLeftWidth)) at = at.parentElement
  if (!at) throw new Error('no frame around it')
  const s = getComputedStyle(at)
  const px = (x: string) => Number.parseFloat(x) || 0
  return { line: px(s.borderLeftWidth), inset: px(s.borderLeftWidth) + px(s.paddingLeft), color: s.borderLeftColor }
}

it.each<[string, ReactElement]>([
  ['TextField', <v.TextField label="A" value="" onChange={no} />],
  ['TextArea', <v.TextArea label="A" value="" onChange={no} />],
  ['SearchBar', <v.SearchBar placeholder="A" value="" onChange={no} />],
  ['FieldText', <v.FieldText value="" onChangeText={no} />],
])('%s: a line at rest, a thicker one in focus, and the text stays put', (_, field) => {
  render(field)
  const input = screen.getByRole('textbox')
  const rest = frame(input)
  expect(rest.line).toBe(1)
  expect(contrastRatio(rest.color.replace(/, 1\.00\)/, ')').replace('rgba', 'rgb'), t.bg)).toBeGreaterThan(3)
  fireEvent.focus(input)
  const focus = frame(input)
  expect(focus.line).toBe(2)
  expect(focus.inset).toBe(rest.inset)
})
