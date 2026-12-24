'use client'
import { cloneElement, type ComponentProps, type MouseEvent, type ReactElement } from 'react'
import { cx, useMergedRef } from './system'

type Props = Record<string, unknown>
type Handler = (...args: unknown[]) => void

/** The app's element with a component's props: its own win, and classes, styles, handlers and refs of both hold. */
function merge(ours: Props, theirs: Props): Props {
  const out = { ...ours }
  for (const [k, v] of Object.entries(theirs)) {
    const own = ours[k]
    if (v === undefined || k === 'ref' || (k === 'children' && own != null)) continue
    if (k === 'className') out[k] = cx(own as string, v as string)
    else if (k === 'style') out[k] = { ...(own as object), ...(v as object) }
    else if (/^on[A-Z]/.test(k) && typeof own === 'function')
      out[k] = (...args: unknown[]) => {
        ;(v as Handler)(...args)
        ;(own as Handler)(...args)
      }
    else out[k] = v
  }
  return out
}

/** A click that opens a link elsewhere (a new tab, a download): the page stays, so nothing should change on it. */
export const elsewhere = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey

/**
 * A component's own `<button>` or `<a>`, or the app's element in its place (`render={<RouterLink to="/x" />}`). A link
 * has no `disabled`: it stops taking clicks and the focus instead, and `data-disabled` is there for the CSS.
 */
export function Slot({
  as: Tag,
  render,
  disabled,
  type,
  ...ours
}: {
  as: 'button' | 'a'
  render?: ReactElement
  href?: string
  rel?: string
  target?: string
} & ComponentProps<'button'>) {
  const theirs = (render?.props ?? {}) as Props
  const ref = useMergedRef(ours.ref, theirs.ref as typeof ours.ref)
  if (Tag === 'button' && !render) return <button type={type ?? 'button'} disabled={disabled} {...ours} />
  const off = disabled || ours['aria-disabled'] === true
  const link: Props = {
    ...ours,
    ...(Tag === 'a' && type && { type }),
    ...(off && { 'aria-disabled': true, onClick: (e: MouseEvent) => e.preventDefault() }),
    ...(disabled && { 'data-disabled': true, tabIndex: -1 }),
  }
  if (!render) return <a {...link} {...(disabled && { href: undefined, role: 'link', tabIndex: undefined })} />
  return cloneElement(render, {
    ...merge(link, off ? { ...theirs, onClick: undefined, ...(disabled && { tabIndex: undefined }) } : theirs),
    ref,
  } as Props)
}
