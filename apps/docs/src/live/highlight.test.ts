import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { highlight } from './highlight'

const comments = (code: string) =>
  highlight(code)
    .filter((n): n is ReactElement<{ style: { color: string }; children: string }> => typeof n === 'object' && !!n)
    .filter((n) => n.props.style.color === 'var(--vsl-on-var)')
    .map((n) => n.props.children)

const coloured = (code: string, colour: string) =>
  highlight(code)
    .filter((n): n is ReactElement<{ style: { color: string }; children: string }> => typeof n === 'object' && !!n)
    .filter((n) => n.props.style.color === colour)
    .map((n) => n.props.children)

describe('highlight', () => {
  it('a hex colour is one token, not digits picked out of it; a word keeps its digits', () => {
    expect(coloured('color: #1e1e2e; h1 s2', 'var(--vsl-warn)')).toEqual(['#1e1e2e'])
    expect(comments('#!/bin/sh\n')).toEqual(['#!/bin/sh'])
  })
  it('a shell comment is one; a hex colour is not the start of one', () => {
    expect(comments('npm i x # the kit\n')).toEqual(['# the kit'])
    expect(comments('--vsl-color: #e11d48; /* crit */')).toEqual(['/* crit */'])
  })
})
