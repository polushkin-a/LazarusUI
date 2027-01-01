'use client'
// Behaviour shared by the layers that cover the page (Dialog, Drawer) and the ones that open next to a trigger
// (Popover, MenuButton). Not part of the public API.
import { useControlled, useLatest } from '@unspoken/vessel-ui-core/react'
import {
  cloneElement,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { composing, type FloatingOptions, lockScroll, useFloating, useIsoLayoutEffect } from './a11y'

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
const START = '[autofocus], [data-autofocus]'

// The modal dialogs open now, the topmost last. All but that one are out of reach, whatever is drawn over them.
let modals: HTMLElement[] = []
const onModals = new Set<() => void>()
/** Where the focus goes when each of them closes. */
const backs = new WeakMap<HTMLElement, HTMLElement | null>()
const setModals = (next: HTMLElement[]) => {
  modals = next
  for (const heard of onModals) heard()
}
/** The topmost modal dialog: what has to be used while it is open has to stand in it. */
export const topModal = (): HTMLElement | undefined => modals.at(-1)
/** Calls `heard` when a modal dialog opens or closes; returns the undo. */
export function watchModals(heard: () => void): () => void {
  onModals.add(heard)
  return () => onModals.delete(heard)
}

/**
 * Shows a native `<dialog>` as a modal while `active`: the browser puts it in the top layer, makes the page behind it
 * inert and turns Esc into `onCancel`. Focus starts on `[autofocus]` / `[data-autofocus]` inside and returns to where
 * it was; the page behind doesn't scroll. The dialog never closes itself: the parent does, by unmounting it.
 */
export function useModal(ref: RefObject<HTMLDialogElement | null>, active: boolean, onCancel?: () => void) {
  const cancel = useLatest(onCancel)
  useIsoLayoutEffect(() => {
    const d = ref.current
    if (!active || !d) return
    backs.set(d, document.activeElement as HTMLElement | null)
    if (typeof d.showModal === 'function') {
      if (!d.open) d.showModal()
    } else d.setAttribute('open', '')
    // showModal() only honours the `autofocus` attribute; React's autoFocus doesn't set it, so pick explicitly.
    d.querySelector<HTMLElement>(START)?.focus()
    const unlock = lockScroll()
    const onCancelEvent = (e: Event) => {
      e.preventDefault()
      cancel.current?.()
    }
    // A browser may close it anyway (Chrome does when a second close request follows a refused one with no press in
    // between: Esc again, Android's back). Only the parent closes it, so it opens again where it was.
    let focused: Element | null = null
    const onFocus = () => {
      focused = document.activeElement
    }
    const onClosed = () => {
      if (d.open) return
      d.showModal()
      if (focused instanceof HTMLElement && d.contains(focused)) focused.focus()
    }
    d.addEventListener('cancel', onCancelEvent)
    d.addEventListener('focusin', onFocus)
    d.addEventListener('close', onClosed)
    onFocus()
    setModals([...modals, d])
    return () => {
      setModals(modals.filter((m) => m !== d))
      const before = backs.get(d) ?? null
      // One opened from this one and still open has nowhere to return to: it returns to where this one would.
      for (const m of modals) if (d.contains(backs.get(m) ?? null)) backs.set(m, before)
      d.removeEventListener('cancel', onCancelEvent)
      d.removeEventListener('focusin', onFocus)
      d.removeEventListener('close', onClosed)
      if (d.open && typeof d.close === 'function') d.close()
      unlock()
      if (before?.isConnected) before.focus()
    }
  }, [active])
}

/**
 * Handlers for the scrim (the `<dialog>` box around the card): a press on it runs `onPress`, only when it also began
 * there. A drag that selects text in the card and is let go over the scrim clicks the `<dialog>` too, and must not
 * close it.
 */
export function useScrim(onPress?: () => void) {
  const began = useRef(false)
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      began.current = e.target === e.currentTarget
    },
    onClick: (e: MouseEvent<HTMLElement>) => {
      const own = began.current
      began.current = false
      if (own && e.target === e.currentTarget) onPress?.()
    },
  }
}

const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Keeps a layer mounted for `ms` after `open` turns false, so it can play its way out (`closing`). */
export function useExit(open: boolean, ms: number): { mounted: boolean; closing: boolean } {
  const [phase, setPhase] = useState<'open' | 'closing' | 'closed'>(open ? 'open' : 'closed')
  const now = open ? 'open' : phase === 'open' ? 'closing' : phase
  if (now !== phase) setPhase(now)
  useEffect(() => {
    if (now !== 'closing') return
    const id = setTimeout(() => setPhase('closed'), still() ? 0 : ms)
    return () => clearTimeout(id)
  }, [now, ms])
  return { mounted: now !== 'closed', closing: now === 'closing' }
}

/** What a trigger element is given; every VesselUI button passes these on to its `<button>`. */
interface TriggerProps {
  id?: string
  onClick?: (e: MouseEvent<HTMLElement>) => void
  'aria-haspopup'?: 'dialog' | 'menu'
  'aria-expanded'?: boolean
  'aria-controls'?: string
}
/** Where and when a popup opens. */
export interface PopupProps extends Pick<FloatingOptions, 'side' | 'align' | 'offset'> {
  /** The button that opens it: one element that passes `onClick`, `id` and `aria-*` on, as every button here does. */
  trigger: ReactElement
  /** Controlled state; leave out and the popup keeps its own. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

/** What takes focus in a layer that opens. */
type Focus = (layer: HTMLElement) => HTMLElement | null | undefined
interface LayerOptions extends FloatingOptions {
  focus: Focus
  back: () => void
  anchor?: RefObject<HTMLElement | null>
}

/**
 * A layer that is open over the page without blocking it: Esc, a press outside and focus moving elsewhere close it.
 * Spread `root` on the wrapper around all that belongs to it, and `layerProps` on the layer. `back` returns the focus.
 * It stands next to `anchor`, or else the wrapper.
 */
export function useLayer(
  open: boolean,
  setOpen: (open: boolean) => void,
  { focus, back, anchor, ...place }: LayerOptions,
) {
  const wrap = useRef<HTMLSpanElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const own = useId()
  const leaving = useRef(false)
  const close = (refocus = true) => {
    if (!open) return
    setOpen(false)
    // The focus leaves the layer on this very way: not a second reason to close.
    leaving.current = true
    if (refocus) back()
    leaving.current = false
  }
  // Shown first: what is hidden takes no focus.
  useFloating(anchor ?? wrap, layer, open, place)
  useIsoLayoutEffect(() => {
    const l = layer.current
    if (open && l) (focus(l) ?? l).focus({ preventScroll: true })
  }, [open])
  useEffect(() => {
    if (!open) return
    const onDown = (e: Event) => {
      if (!wrap.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  })
  return {
    close,
    layerProps: { ref: layer, id: own, popover: 'manual', tabIndex: -1 } as const,
    root: {
      ref: wrap,
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        // An input method mid-conversion owns its Escape; a layer inside this one takes its own first.
        if (e.key !== 'Escape' || !open || e.defaultPrevented || composing(e)) return
        // So does a modal opened from this one, on the browser's `cancel`.
        if (layer.current?.contains((e.target as Element).closest('dialog'))) return
        e.preventDefault()
        close()
      },
      onBlur: (e: FocusEvent<HTMLElement>) => {
        const to = e.relatedTarget as Node | null
        if (to && !leaving.current && !wrap.current?.contains(to)) close(false)
      },
    },
  }
}

/** A layer that opens next to its trigger, which toggles it. Render `trigger` and the layer inside the wrapper. */
export function usePopup(
  { trigger, open: openProp, defaultOpen = false, onOpenChange, side, align, offset }: PopupProps,
  kind: 'dialog' | 'menu',
  focus: Focus = (l) => l.querySelector<HTMLElement>(START) ?? l.querySelector<HTMLElement>(FOCUSABLE),
) {
  const [open, setOpen] = useControlled(openProp, defaultOpen, onOpenChange)
  const props = trigger.props as TriggerProps
  const own = useId()
  const id = props.id ?? `${own}-trigger`
  const back = () => document.getElementById(id)?.focus()
  const { close, layerProps, root } = useLayer(open, setOpen, { focus, back, side, align, offset })
  return {
    open,
    setOpen,
    close,
    triggerId: id,
    trigger: cloneElement(trigger as ReactElement<TriggerProps>, {
      id,
      'aria-haspopup': kind,
      'aria-expanded': open,
      'aria-controls': open ? layerProps.id : undefined,
      onClick: (e: MouseEvent<HTMLElement>) => {
        props.onClick?.(e)
        if (!e.defaultPrevented) setOpen(!open)
      },
    }),
    layerProps,
    root,
  }
}
