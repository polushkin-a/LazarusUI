// Live, editable examples: the snippet is compiled in the browser (sucrase: TSX → JS) and run with every
// @lazarus-ui/web export and the React hooks in scope. A snippet is either one JSX expression, or code that defines
// `function Demo()`.
import * as Lz from '@lazarus-ui/web'
import { Component, type ComponentProps, type CSSProperties, type ReactNode, useMemo, useState } from 'react'
import * as React from 'react'
import { el } from '../el'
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

const Frame = el('div', 'site-frame')
const Stage = el('div', 'site-stage')
const Bar = el('div', 'site-live-bar')
const PreBox = el('pre', 'site-pre')
// Focusable, so a keyboard user can scroll a wide snippet.
const Pre = (props: ComponentProps<'pre'>) => <PreBox tabIndex={0} {...props} />
const Editor = el('textarea', 'site-editor')
const ErrorPre = el('pre', 'site-error')
const ErrorBox = (props: ComponentProps<'pre'>) => <ErrorPre role="alert" {...props} />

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
      <Stage data-center={center || undefined} style={pad ? ({ '--site-pad': pad } as CSSProperties) : undefined}>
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
