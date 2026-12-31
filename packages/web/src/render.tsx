'use client'
import {
  cloneElement,
  type ComponentProps,
  type MouseEvent,
  type ReactElement,
  type RefCallback,
  useCallback,
  useRef,
  useSyncExternalStore,
} from 'react'
import { useIsoLayoutEffect } from './a11y'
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

const never = () => () => {}

/** Takes the address off a link of the app's while it is `off`, and gives it back: a disabled link that keeps it still
 * opens from the browser's own menu. In the DOM, since only the link itself knows which of its props makes the address
 * and may draw itself anew; drawn as another element it would lose the focus. `asleep` where there is no DOM yet, in the
 * HTML of a server: there the address stays, and the link has to be `inert`. */
function useNoAddress(off: boolean): [RefCallback<HTMLElement>, asleep: boolean] {
  const again = useRef<() => void>(null)
  // A ref, not an effect: the link may put another element in its place while nothing is drawn here.
  const link = useCallback(
    (el: HTMLElement | null) => {
      if (!off || !el) return
      let kept: string | null = null
      // Without its address it is no link by itself.
      const named = el.hasAttribute('role')
      const strip = () => {
        const href = el.getAttribute('href')
        if (href === null) return
        kept = href
        Element.prototype.removeAttribute.call(el, 'href')
        if (!named) el.setAttribute('role', 'link')
      }
      strip()
      again.current = strip
      // React takes an address away that is gone already: that is no change to watch, but there is none to give back.
      el.removeAttribute = (name) => {
        if (name === 'href') kept = null
        Element.prototype.removeAttribute.call(el, name)
      }
      const watch = new MutationObserver(strip)
      watch.observe(el, { attributes: true, attributeFilter: ['href'] })
      return () => {
        watch.disconnect()
        again.current = null
        Reflect.deleteProperty(el, 'removeAttribute')
        if (kept !== null && !el.hasAttribute('href')) el.setAttribute('href', kept)
        if (!named) el.removeAttribute('role')
      }
    },
    [off],
  )
  // Drawn here with another address it has none at once, not only when the observer hears of it.
  useIsoLayoutEffect(() => again.current?.())
  const asleep = useSyncExternalStore(
    never,
    () => false,
    () => off,
  )
  return [link, asleep]
}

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
  const off = !!disabled || ours['aria-disabled'] === true
  const plain = render?.type === 'a'
  const custom = !!render && typeof render.type !== 'string'
  const [element, asleep] = useNoAddress(off && custom)
  const ref = useMergedRef(ours.ref, theirs.ref as typeof ours.ref, element)
  if (Tag === 'button' && !render) return <button type={type ?? 'button'} disabled={disabled} {...ours} />
  const link: Props = {
    ...ours,
    ...(Tag === 'a' && type && { type }),
    ...(off && { 'aria-disabled': true, onClick: (e: MouseEvent) => e.preventDefault() }),
    // Without its address a link takes no focus by itself.
    ...(off && (custom || plain) && { tabIndex: ours.tabIndex ?? 0 }),
    ...(off && plain && { role: ours.role ?? 'link' }),
    ...(disabled && { 'data-disabled': true, tabIndex: -1 }),
  }
  if (!render) return <a {...link} {...(disabled && { href: undefined, role: 'link', tabIndex: undefined })} />
  return cloneElement(render, {
    ...merge(link, off ? { ...theirs, onClick: undefined, ...(disabled && { tabIndex: undefined }) } : theirs),
    // A router's defaults cannot make a disabled link available before or after hydration.
    ...(off && { 'aria-disabled': true }),
    ...(asleep && { inert: true }),
    ...(off && plain && { href: undefined }),
    ref,
  } as Props)
}
