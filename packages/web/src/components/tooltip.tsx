'use client'
// Tooltip: a hint bubble with an optional shortcut keycap, on hover and focus.
// Parts: .vsl-tooltip · __bubble · __shortcut. Tokens: --vsl-tooltip-bg (--vsl-s3) · --vsl-tooltip-radius 10 ·
// --vsl-tooltip-font-size 12.5 · --vsl-tooltip-max-width 280 · --vsl-tooltip-white-space (normal) · --vsl-z-tooltip 1100.
// APG tooltip: the trigger (the single child element) carries `aria-describedby`; the bubble shows on hover and on
// keyboard focus, stays while the pointer is over it, and Esc hides it (WCAG 1.4.13). It's shown in the top layer
// (`popover`), placed above the trigger — below when there's no room — so no `overflow: hidden` parent clips it.
import {
  type FocusEvent,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { useFloating } from '../a11y'
import { type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
import './tooltip.css'

export interface TooltipProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  label: ReactNode
  /** A keycap after the label (`Ctrl+K`). */
  shortcut?: string
  /** The trigger. A single element gets `aria-describedby` itself; anything else is wrapped. */
  children: ReactNode
  /** Controlled visibility (for previews and tours); leave out to show on hover / focus. */
  open?: boolean
  /** Hover delay in ms before the bubble shows. Default 300; keyboard focus shows it at once. */
  delay?: number
  ref?: Ref<HTMLSpanElement>
}

const focusVisible = (el: Element) => {
  try {
    return el.matches(':focus-visible')
  } catch {
    return true // an engine without :focus-visible — show it, as for keyboard focus
  }
}

/** How long the bubble waits before hiding once the pointer leaves, so it can cross the gap onto the bubble. */
const LEAVE_GRACE = 150

/** Shows on hover and on keyboard focus of the trigger; Esc hides it. */
export function Tooltip({ label, shortcut, children, open: openProp, delay = 300, ref, ...props }: TooltipProps) {
  const id = useId()
  const wrap = useRef<HTMLSpanElement>(null)
  const bubble = useRef<HTMLSpanElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [own, setOwn] = useState(false)
  const open = openProp ?? own
  const show = (now: boolean) => {
    clearTimeout(timer.current)
    if (now || delay <= 0) setOwn(true)
    else timer.current = setTimeout(() => setOwn(true), delay)
  }
  const hide = () => {
    clearTimeout(timer.current)
    setOwn(false)
  }
  // The bubble sits `offset` px off the trigger: crossing that gap leaves the trigger before the bubble (a DOM child,
  // so entering it re-enters the wrapper) is reached. A short grace keeps it up (WCAG 1.4.13 hoverable).
  const hideSoon = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOwn(false), LEAVE_GRACE)
  }
  const wrapRef = useMergedRef(wrap, ref)
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open || openProp !== undefined) return
    // Before anyone else: the first Esc is the hint's, the next one that of the dialog or menu it is in.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return
      e.preventDefault()
      hide()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [open, openProp])
  useFloating(wrap, bubble, open, { side: 'top', offset: 8 })
  const trigger = isValidElement(children)
    ? cloneElement(children as ReactElement<{ 'aria-describedby'?: string }>, {
        'aria-describedby':
          [(children as ReactElement<{ 'aria-describedby'?: string }>).props['aria-describedby'], id]
            .filter(Boolean)
            .join(' ') || undefined,
      })
    : children
  const { className, style, rest } = rootProps('vsl-tooltip', props)
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hover / focus on the wrapper only shows the bubble; the trigger is the child
    <span
      ref={wrapRef}
      aria-describedby={isValidElement(children) ? undefined : id}
      {...rest}
      className={className}
      style={style}
      onPointerEnter={(e) => {
        rest.onPointerEnter?.(e)
        if (e.pointerType === 'touch') return
        if (own)
          clearTimeout(timer.current) // back from the gap onto the trigger or the bubble
        else show(false)
      }}
      onPointerLeave={(e) => {
        rest.onPointerLeave?.(e)
        hideSoon()
      }}
      onFocus={(e: FocusEvent<HTMLSpanElement>) => {
        rest.onFocus?.(e)
        // Only keyboard focus (focus-visible) — a click that focuses a button shouldn't pop the hint.
        if (focusVisible(e.target as Element)) show(true)
      }}
      onBlur={(e: FocusEvent<HTMLSpanElement>) => {
        rest.onBlur?.(e)
        hide()
      }}
    >
      {trigger}
      <span
        ref={bubble}
        className="vsl-tooltip__bubble"
        id={id}
        role="tooltip"
        popover="manual"
        data-open={open || undefined}
      >
        {label}
        {shortcut && <span className="vsl-tooltip__shortcut">{shortcut}</span>}
      </span>
    </span>
  )
}
