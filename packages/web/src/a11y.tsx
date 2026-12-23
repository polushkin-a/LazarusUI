'use client'
// Internal interaction helpers shared by the components — the WAI-ARIA Authoring Practices patterns
// (https://www.w3.org/WAI/ARIA/apg/) the reference libraries (Radix, React Aria, Base UI) implement:
// - roving focus: a composite widget is ONE tab stop; arrows / Home / End (and typeahead) move inside it,
//   mirrored in right-to-left layouts;
// - form values: custom controls submit with a `<form>` through hidden inputs, like native ones;
// - floating layers: popups go to the browser's top layer (`popover`) so no `overflow: hidden` ancestor clips them,
//   while staying in the DOM tree, so they still inherit the theme's CSS variables.
// Not part of the public API.
import { clamp, type FloatAlign, type FloatSide, placeFloating } from '@vessel-ui/core'
import { type KeyboardEvent, type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { useControlled } from './system'

/** An IME is mid-composition (Japanese, Chinese, Korean input): its Enter confirms the conversion, not the field. */
export const composing = (e: KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229

/** Right-to-left? Reads the nearest `dir` attribute (`<html dir="rtl">`, a `dir` on any ancestor). */
export function isRtl(el: Element | null): boolean {
  return el?.closest('[dir]')?.getAttribute('dir')?.toLowerCase() === 'rtl'
}

const enabled = (el: HTMLElement) => !el.matches(':disabled, [aria-disabled="true"], [hidden]')

export interface RovingOptions {
  /** Items inside the widget, as a selector (`[role="tab"]`). */
  items: string
  /** Which arrows move: horizontal (←/→, mirrored in RTL), vertical (↑/↓) or both. Default `both`. */
  orientation?: 'horizontal' | 'vertical' | 'both'
  /** Wrap from the last item to the first. Default true. */
  loop?: boolean
  /** Typing a letter jumps to the next item whose text starts with it. */
  typeahead?: boolean
  /** Selection follows focus (radio groups, automatic tabs): the moved-to item is clicked. */
  select?: boolean
  /** Items wrap into rows (a grid of cells): ↑/↓ move a whole row, measured from the layout. */
  grid?: boolean
  /** Let focus land on `aria-disabled` items (APG trees and menus keep them discoverable). Default false. */
  focusDisabled?: boolean
}

/** A keydown handler for a composite widget's root: moves focus between `items` the way the APG patterns do. */
export function useRovingKeys({
  items,
  orientation = 'both',
  loop = true,
  typeahead,
  select,
  grid,
  focusDisabled,
}: RovingOptions) {
  const search = useRef({ text: '', at: 0 })
  return (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
    const root = e.currentTarget
    const list = [...root.querySelectorAll<HTMLElement>(items)].filter((el) =>
      focusDisabled ? !el.matches(':disabled, [hidden]') : enabled(el),
    )
    const [first] = list
    if (!first) return
    const from = (e.target as HTMLElement).closest<HTMLElement>(items)
    const at = from ? list.indexOf(from) : -1
    const h = orientation !== 'vertical'
    const v = orientation !== 'horizontal'
    const fwd = isRtl(root) ? -1 : 1
    // In a grid, a row is the run of items sharing the first item's top edge.
    const row = grid ? list.filter((el) => el.offsetTop === first.offsetTop).length : 1
    const step = row > 1 && row < list.length ? row : 1
    let next: number | null = null
    if (e.key === 'ArrowRight' && h) next = at + fwd
    else if (e.key === 'ArrowLeft' && h) next = at - fwd
    else if (e.key === 'ArrowDown' && v) next = step > 1 ? Math.min(at + step, list.length - 1) : at + 1
    else if (e.key === 'ArrowUp' && v) next = step > 1 ? Math.max(at - step, 0) : at - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = list.length - 1
    else if (typeahead && e.key.length === 1) {
      const now = Date.now()
      const s = search.current
      const fresh = now - s.at > 500
      // A space only searches mid-word ("paste s"); on its own it stays the activation key.
      if (e.key === ' ' && (fresh || !s.text)) return
      s.text = (fresh ? '' : s.text) + e.key.toLowerCase()
      s.at = now
      // A repeated letter cycles through the items that start with it; a longer prefix searches from here.
      const same = [...s.text].every((c) => c === s.text[0])
      const needle = same ? s.text.slice(0, 1) : s.text
      const start = same ? at + 1 : Math.max(at, 0)
      for (let i = 0; i < list.length; i++) {
        const n = (start + i) % list.length
        if ((list[n]?.textContent ?? '').trim().toLowerCase().startsWith(needle)) {
          next = n
          break
        }
      }
      if (next === null) return
    }
    if (next === null) return
    e.preventDefault()
    // From the container itself (no item focused yet): a step back lands on the last item — ←, or → in RTL.
    if (at < 0 && (e.key === 'ArrowUp' || next < 0)) next = list.length - 1
    next = loop ? (next + list.length) % list.length : clamp(next, 0, list.length - 1)
    const target = list[next] as HTMLElement
    target.focus()
    if (select && target !== from) target.click()
  }
}

/** The index that takes the tab stop: the selected item, or else the first enabled one. */
export function tabStop<T>(items: T[], isSelected: (t: T) => boolean, isDisabled: (t: T) => boolean = () => false) {
  const sel = items.findIndex((t) => isSelected(t) && !isDisabled(t))
  return sel >= 0 ? sel : items.findIndex((t) => !isDisabled(t))
}

export interface ChoiceOptions<O extends { value: string; disabled?: boolean }> {
  options: O[]
  /** Controlled value; leave out for an uncontrolled group. */
  value?: string
  /** The uncontrolled start value (default: the first option's). */
  defaultValue?: string
  onChange?: (v: string) => void
  /** Disables every option. */
  disabled?: boolean
  /** The caller's own key handler: runs first, and `preventDefault()` there skips the arrow keys. */
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void
}

// Option values become id parts: anything but letters, digits and `-` is escaped (` ` → `_20`), so a value with
// spaces still makes one id that aria-controls / aria-labelledby can name.
const idPart = (v: string) => v.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.charCodeAt(0).toString(16)}`)
/** The id of tab `value` in the tab list `base`. */
export const tabId = (base: string, v: string) => `${base}-tab-${idPart(v)}`
/** The id of the panel for tab `value` in the tab list `base`. */
export const panelId = (base: string, v: string) => `${base}-panel-${idPart(v)}`

/**
 * One choice out of a row of buttons — the APG radio group and tab list share it: controlled-or-not value, one tab
 * stop (the choice, else the first enabled option), arrows / Home / End that move and select. Spread `group` on the
 * container and `item(option, index)` on each option's `<button>`.
 */
function useSingleChoice<O extends { value: string; disabled?: boolean }>(
  kind: 'radio' | 'tab',
  { options, value: valueProp, defaultValue, onChange, disabled, onKeyDown }: ChoiceOptions<O>,
  /** A tab list's `id`: the tabs get ids, and the selected one points at its `TabPanel`. */
  base?: string,
) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const tab = kind === 'tab'
  const roving = useRovingKeys({ items: `[role="${kind}"]`, select: true, orientation: tab ? 'horizontal' : 'both' })
  const off = (o: O) => !!(disabled || o.disabled)
  const stop = tabStop(options, (o) => o.value === value, off)
  return {
    value,
    group: {
      role: tab ? 'tablist' : 'radiogroup',
      'aria-orientation': tab ? 'horizontal' : undefined,
      'aria-disabled': disabled || undefined,
      onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(e)
        roving(e)
      },
    } as const,
    item: (o: O, i: number) => {
      const selected = o.value === value
      return {
        type: 'button',
        role: kind,
        id: tab && base ? tabId(base, o.value) : undefined,
        'aria-controls': tab && base && selected ? panelId(base, o.value) : undefined,
        'aria-checked': tab ? undefined : selected,
        'aria-selected': tab ? selected : undefined,
        tabIndex: i === stop ? 0 : -1,
        'data-selected': selected || undefined,
        disabled: off(o),
        onClick: () => setValue(o.value),
      } as const
    },
  }
}

/** The APG radio group behind Segmented, RadioGroup and ConnectedGroup (see `useSingleChoice`). */
export const useRadioGroup = <O extends { value: string; disabled?: boolean }>(opts: ChoiceOptions<O>) =>
  useSingleChoice('radio', opts)

/** The APG tab list behind Tabs, ScrollableTabs and FloatingTabBar; give `id` to link the tabs to a `TabPanel`. */
export const useTabList = <O extends { value: string; disabled?: boolean }>(opts: ChoiceOptions<O>, id?: string) =>
  useSingleChoice('tab', opts, id)

/** Hidden inputs that carry a custom control's value into a `<form>` submission. One input per array item. */
export function FormValue({
  name,
  value,
  form,
  disabled,
}: {
  name?: string
  value: string | number | boolean | readonly string[] | null | undefined
  form?: string
  disabled?: boolean
}) {
  if (!name || value == null || value === false) return null
  const values = Array.isArray(value) ? value : [value === true ? 'on' : String(value)]
  return (
    <>
      {values.map((v, i) => (
        // Position keys: a list may repeat a value, and each copy is one more field in the submission.
        <input key={i} type="hidden" name={name} value={v} form={form} disabled={disabled} />
      ))}
    </>
  )
}

/** A layout effect in the browser, a plain effect on the server (where layout effects warn). */
export const useIsoLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect

export interface FloatingOptions {
  /** Preferred side; flips when there isn't room. Default `bottom`. */
  side?: FloatSide
  /** Which edges line up. Default `start`. */
  align?: FloatAlign
  /** Gap to the anchor, px. */
  offset?: number
  /** Make the layer at least as wide as the anchor. */
  matchWidth?: boolean
}

/**
 * Positions `layer` next to `anchor` while `open`: the layer is shown in the top layer (`popover="manual"`), placed
 * with `position: fixed` through `--_fx` / `--_fy` (and `--_fw` with `matchWidth`; `--_fh` is the height free there), flipped to the other side when
 * it would leave the viewport, clamped horizontally, and kept in place on scroll and resize. It sets
 * `data-side="top|bottom"` for styling.
 */
export function useFloating(
  anchor: RefObject<HTMLElement | null>,
  layer: RefObject<HTMLElement | null>,
  open: boolean,
  { side = 'bottom', align = 'start', offset = 6, matchWidth }: FloatingOptions = {},
) {
  useIsoLayoutEffect(() => {
    const a = anchor.current
    const l = layer.current
    if (!open || !a || !l) return
    if (l.hasAttribute('popover')) {
      try {
        l.showPopover?.()
      } catch {
        // already showing, or popovers unsupported: `position: fixed` still escapes most clipping
      }
    }
    const options = { side, align, offset, rtl: isRtl(a) }
    const place = () => {
      const r = a.getBoundingClientRect()
      const { clientWidth: width, clientHeight: height } = document.documentElement
      if (matchWidth) l.style.setProperty('--_fw', `${r.width}px`)
      // The height it would like: a layer that scrolls (`max-height: var(--_fh)`) is measured whole.
      const tall = Math.max(l.offsetHeight, l.scrollHeight + l.offsetHeight - l.clientHeight)
      const at = placeFloating(r, { width: l.offsetWidth, height: tall }, { width, height }, options)
      // Above the anchor a layer cut to the room there starts at the top edge, so `y` needs no correction.
      l.style.setProperty('--_fx', `${Math.round(at.x)}px`)
      l.style.setProperty('--_fy', `${Math.round(at.y)}px`)
      l.style.setProperty('--_fh', `${Math.floor(at.room)}px`)
      l.dataset.side = at.side
    }
    place()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    ro?.observe(l)
    ro?.observe(a)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      ro?.disconnect()
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
      if (l.hasAttribute('popover')) {
        try {
          l.hidePopover?.()
        } catch {
          // already hidden
        }
      }
    }
  }, [open, side, align, offset, matchWidth])
}

/**
 * Stop the page scrolling under a modal layer; returns the undo. Nested locks count, so the page scrolls again only
 * when the last one goes. The scrollbar's width is kept as padding, so the page doesn't jump sideways when it hides.
 */
export function lockScroll(): () => void {
  const root = document.documentElement
  const locks = Number(root.dataset.vslScrollLocks ?? 0)
  if (!locks) {
    const bar = window.innerWidth - root.clientWidth
    root.dataset.vslOverflow = root.style.overflow
    root.dataset.vslPadding = root.style.paddingInlineEnd
    root.style.overflow = 'hidden'
    if (bar > 0) root.style.paddingInlineEnd = `calc(${root.style.paddingInlineEnd || '0px'} + ${bar}px)`
  }
  root.dataset.vslScrollLocks = String(locks + 1)
  let undone = false
  return () => {
    if (undone) return
    undone = true
    const left = Number(root.dataset.vslScrollLocks ?? 1) - 1
    if (left > 0) {
      root.dataset.vslScrollLocks = String(left)
      return
    }
    root.style.overflow = root.dataset.vslOverflow ?? ''
    root.style.paddingInlineEnd = root.dataset.vslPadding ?? ''
    delete root.dataset.vslScrollLocks
    delete root.dataset.vslOverflow
    delete root.dataset.vslPadding
  }
}
