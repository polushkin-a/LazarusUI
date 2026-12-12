// Live, editable examples: the snippet is compiled in the browser (sucrase: TSX → JS) and run with every
// @lazarus-ui/web export and the React hooks in scope. A snippet is either one JSX expression, or code that defines
// `function Demo()`.
import * as Lz from '@lazarus-ui/web'
import { Component, type ReactNode, useMemo, useState } from 'react'
import * as React from 'react'
import styled from 'styled-components'
import { transform } from 'sucrase'
import { highlight } from './highlight'

const SCOPE: Record<string, unknown> = {
  ...Lz,
  React,
  useState: React.useState,
  useEffect: React.useEffect,
  useMemo: React.useMemo,
  useRef: React.useRef,
  useCallback: React.useCallback,
}
const NAMES = Object.keys(SCOPE).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k))

function compile(code: string): React.ComponentType {
  const body = /\bfunction Demo\b/.test(code)
    ? `${code}\nreturn Demo`
    : `return function Demo() { return (${code.trim()}) }`
  const js = transform(body.replace(/^import .*$/gm, ''), {
    transforms: ['jsx', 'typescript'],
    jsxRuntime: 'classic',
    production: true,
  }).code
  return new Function(...NAMES, js)(...NAMES.map((n) => SCOPE[n]))
}

class Boundary extends Component<{ children: ReactNode; code: string }, { error: Error | null; code: string }> {
  state = { error: null as Error | null, code: this.props.code }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  static getDerivedStateFromProps(p: { code: string }, s: { code: string }) {
    return p.code !== s.code ? { error: null, code: p.code } : null
  }
  render() {
    return this.state.error ? <ErrorBox>{String(this.state.error.message)}</ErrorBox> : this.props.children
  }
}

const Frame = styled.div`
  border-radius: 20px;
  background: var(--s1);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--outline) 70%, transparent);
  overflow: hidden;
  margin: 16px 0 28px;
`
const Stage = styled.div<{ $center?: boolean; $pad?: string }>`
  padding: ${(p) => p.$pad ?? '32px 24px'};
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: ${(p) => (p.$center ? 'center' : 'flex-start')};
  min-height: 96px;
  background:
    radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--on) 7%, transparent) 1px, transparent 0) 0 0 / 18px 18px,
    var(--bg);
  & > * {
    max-width: 100%;
  }
`
const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 8px 6px 16px;
  border-top: 1px solid color-mix(in srgb, var(--outline) 60%, transparent);
  font: 600 12px var(--font-ui);
  color: var(--on-var);
`
// Focusable, so a keyboard user can scroll a wide snippet.
export const Pre = styled.pre.attrs({ tabIndex: 0 })`
  margin: 0;
  padding: 16px 20px;
  overflow: auto;
  font: 500 13px/1.6 var(--font-mono);
  color: var(--on);
  background: color-mix(in srgb, var(--bg) 60%, var(--s1));
  tab-size: 2;
`
const Editor = styled.textarea`
  display: block;
  width: 100%;
  box-sizing: border-box;
  min-height: 160px;
  margin: 0;
  padding: 16px 20px;
  border: none;
  outline: none;
  resize: vertical;
  font: 500 13px/1.6 var(--font-mono);
  color: var(--on);
  background: color-mix(in srgb, var(--bg) 60%, var(--s1));
  tab-size: 2;
  &:focus {
    box-shadow: inset 0 0 0 2px var(--primary);
  }
`
const ErrorBox = styled.pre.attrs({ role: 'alert' })`
  margin: 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--crit-c);
  color: var(--crit);
  font: 500 12px/1.5 var(--font-mono);
  white-space: pre-wrap;
`

export interface LiveProps {
  code: string
  /** Centre the preview (default: start). */
  center?: boolean
  /** Stage padding (CSS). */
  pad?: string
  /** Start with the code open. */
  open?: boolean
}

/** A live example: the preview on a dotted stage, then the code — toggle it, edit it, copy it, reset it. */
export function Live({ code: initial, center, pad, open }: LiveProps) {
  const [code, setCode] = useState(initial.trim())
  const [show, setShow] = useState(!!open)
  const [edit, setEdit] = useState(false)
  const [copied, setCopied] = useState(false)
  const result = useMemo(() => {
    try {
      return { Demo: compile(code), error: null }
    } catch (e) {
      return { Demo: null, error: (e as Error).message }
    }
  }, [code])
  return (
    <Frame className="docs-live">
      <Stage $center={center} $pad={pad}>
        {result.error ? (
          <ErrorBox>{result.error}</ErrorBox>
        ) : (
          result.Demo && (
            <Boundary code={code}>
              <result.Demo />
            </Boundary>
          )
        )}
      </Stage>
      <Bar>
        <Lz.Button variant="text" size="small" icon={show ? 'expand_less' : 'code'} onClick={() => setShow(!show)}>
          {show ? 'Hide code' : 'Show code'}
        </Lz.Button>
        {show && (
          <Lz.Button variant="text" size="small" icon="edit" onClick={() => setEdit(!edit)}>
            {edit ? 'Done' : 'Edit'}
          </Lz.Button>
        )}
        <span style={{ flex: 1 }} />
        {code !== initial.trim() && (
          <Lz.IconButton icon="refresh" size={32} glyph={17} title="Reset" onClick={() => setCode(initial.trim())} />
        )}
        <Lz.IconButton
          icon={copied ? 'check' : 'content_copy'}
          size={32}
          glyph={16}
          title="Copy code"
          onClick={() => {
            navigator.clipboard?.writeText(code)
            setCopied(true)
            setTimeout(() => setCopied(false), 1200)
          }}
        />
      </Bar>
      {show &&
        (edit ? (
          <Editor spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} aria-label="Example code" />
        ) : (
          <Pre>{highlight(code)}</Pre>
        ))}
    </Frame>
  )
}

/** A static, highlighted code block with a copy button. */
export function Code({ children, lang }: { children: string; lang?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Frame style={{ position: 'relative', margin: '12px 0 20px' }}>
      {/* One opaque chip for the language and the copy button, so a long line scrolls under it, not through it. */}
      <div
        style={{
          position: 'absolute',
          top: 4,
          right: 4,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          paddingLeft: lang ? 10 : 0,
          borderRadius: 12,
          background: 'color-mix(in srgb, var(--bg) 60%, var(--s1))',
        }}
      >
        {lang && <span style={{ font: '600 11px var(--font-mono)', color: 'var(--on-var)' }}>{lang}</span>}
        <Lz.IconButton
          icon={copied ? 'check' : 'content_copy'}
          size={32}
          glyph={16}
          title="Copy"
          onClick={() => {
            navigator.clipboard?.writeText(children)
            setCopied(true)
            setTimeout(() => setCopied(false), 1200)
          }}
        />
      </div>
      <Pre style={{ paddingRight: lang ? 96 : 52 }}>{highlight(children.trim())}</Pre>
    </Frame>
  )
}
