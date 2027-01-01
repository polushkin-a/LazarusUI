'use client'
// Internal interaction helpers shared by the components — the WAI-ARIA Authoring Practices patterns
// (https://www.w3.org/WAI/ARIA/apg/) the reference libraries (Radix, React Aria, Base UI) implement:
// - roving focus: a composite widget is ONE tab stop; arrows / Home / End (and typeahead) move inside it,
//   mirrored in right-to-left layouts;
// - floating layers: popups go to the browser's top layer (`popover`) so no `overflow: hidden` ancestor clips them,
//   while staying in the DOM tree, so they still inherit the theme's CSS variables.
// Not part of the public API.
import { useControlled, useIsoLayoutEffect } from '@unspoken/vessel-ui-core/react'
import type { FloatAlign, FloatSide } from '@unspoken/vessel-ui-core'
import { clamp, placeBeside, placeFloating } from '@unspoken/vessel-ui-core/internal'
import { type KeyboardEvent, type RefObject, useRef } from 'react'

/** An IME is mid-composition (Japanese, Chinese, Korean input): its Enter confirms the conversion, not the field. */
export const composing = (e: KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229

/** A key held with Alt, Ctrl or ⌘: a shortcut of the browser's or the app's (Alt+← goes back), not a move in a control. */
export const chord = (e: { altKey: boolean; ctrlKey: boolean; metaKey: boolean }) => e.altKey || e.ctrlKey || e.metaKey

/** Whether an element has the focus from the keyboard, not from a click. */
export const focusVisible = (el: Element) => {
  try {
    return el.matches(':focus-visible')
  } catch {
    return true // an engine without :focus-visible: as for the keyboard
  }
}

/** Where the page runs. */
export const platform = () =>
  (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform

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
  /** Items wrap into rows (a grid of cells): ↑/↓ move to the row above or below, measured from the layout. */
  grid?: boolean
  /** Let focus land on `aria-disabled` items (APG trees and menus keep them discoverable). Default false. */
  focusDisabled?: boolean
  /** The root's own selector, where a widget of the same kind may stand inside it (a submenu): each one moves among its
   * own items only. */
  nested?: string
}

/** The item nearest to `from` in the next row down (`dir` 1) or up; `from` itself where there is none. By where they
 * stand, since `list` has no disabled items: counting them would slide into another column. */
function inRow(list: HTMLElement[], from: HTMLElement, dir: 1 | -1) {
  const away = (el: HTMLElement) => dir * (el.offsetTop - from.offsetTop)
  const beyond = list.filter((el) => away(el) > 0)
  const near = Math.min(...beyond.map(away))
  const aside = (el: HTMLElement) => Math.abs(el.offsetLeft - from.offsetLeft)
  const [to = from] = beyond.filter((el) => away(el) === near).sort((a, b) => aside(a) - aside(b))
  return list.indexOf(to)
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
  nested,
}: RovingOptions) {
  const search = useRef({ text: '', at: 0 })
  return (e: KeyboardEvent<HTMLElement>) => {
    if (chord(e) || e.defaultPrevented) return
    const root = e.currentTarget
    const own = (el: Element) => !nested || el.closest(nested) === root
    if (!own(e.target as Element)) return
    const list = [...root.querySelectorAll<HTMLElement>(items)].filter(
      (el) => own(el) && (focusDisabled ? !el.matches(':disabled, [hidden]') : enabled(el)),
    )
    const [first] = list
    if (!first) return
    const from = (e.target as HTMLElement).closest<HTMLElement>(items)
    const at = from ? list.indexOf(from) : -1
    const h = orientation !== 'vertical'
    const v = orientation !== 'horizontal'
    const fwd = isRtl(root) ? -1 : 1
    const rows = grid && from && list.some((el) => el.offsetTop !== first.offsetTop)
    let next: number | null = null
    if (e.key === 'ArrowRight' && h) next = at + fwd
    else if (e.key === 'ArrowLeft' && h) next = at - fwd
    else if (e.key === 'ArrowDown' && v) next = rows ? inRow(list, from, 1) : at + 1
    else if (e.key === 'ArrowUp' && v) next = rows ? inRow(list, from, -1) : at - 1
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
      // "9" finds 09:00 too.
      const starts = (el: HTMLElement | undefined, text: string) => {
        const name = (el?.textContent ?? '').trim().toLowerCase()
        return name.startsWith(text) || name.replace(/^0(?=\d)/, '').startsWith(text)
      }
      // A repeated letter cycles through the items that start with it (but "11" is a number, where there is one); a
      // longer prefix searches from here.
      const number = /^\d\d/.test(s.text) && list.some((el) => starts(el, s.text))
      const same = !number && [...s.text].every((c) => c === s.text[0])
      const needle = same ? s.text.slice(0, 1) : s.text
      const start = same ? at + 1 : Math.max(at, 0)
      for (let i = 0; i < list.length; i++) {
        const n = (start + i) % list.length
        if (starts(list[n], needle)) {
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
function tabStop<T>(items: T[], isSelected: (t: T) => boolean, isDisabled: (t: T) => boolean = () => false) {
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
  /** `onChange` also hears a press on the chosen option. */
  repeats?: boolean
  /** Disables every option. */
  disabled?: boolean
  required?: boolean
  invalid?: boolean
  /** The caller's own key handler: runs first, and `preventDefault()` there skips the arrow keys. */
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void
}

// Option values become id parts: anything but letters, digits and `-` is escaped (` ` → `_20`), so a value with
// spaces still makes one id that aria-controls / aria-labelledby can name.
export const idPart = (v: string) => v.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.charCodeAt(0).toString(16)}`)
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
  {
    options,
    value: valueProp,
    defaultValue,
    onChange,
    repeats,
    disabled,
    required,
    invalid,
    onKeyDown,
  }: ChoiceOptions<O>,
  /** A tab list's `id`: the tabs get ids, and the selected one points at its `TabPanel`. */
  base?: string,
) {
  const [value, setValue, reset] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const tab = kind === 'tab'
  const roving = useRovingKeys({ items: `[role="${kind}"]`, select: true, orientation: tab ? 'horizontal' : 'both' })
  const off = (o: O) => !!(disabled || o.disabled)
  const stop = tabStop(options, (o) => o.value === value, off)
  return {
    value,
    reset,
    group: {
      role: tab ? 'tablist' : 'radiogroup',
      'aria-orientation': tab ? 'horizontal' : undefined,
      'aria-disabled': disabled || undefined,
      'aria-required': tab ? undefined : required || undefined,
      'aria-invalid': (!tab && invalid) || undefined,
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
        onClick: () => (repeats || !selected) && setValue(o.value),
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

export { useIsoLayoutEffect }

export interface FloatingOptions {
  /** Preferred side; flips when there isn't room. Default `bottom`. */
  side?: FloatSide
  /** Which edges line up. Default `start`. */
  align?: FloatAlign
  /** Gap to the anchor, px. */
  offset?: number
  /** Make the layer at least as wide as the anchor. */
  matchWidth?: boolean
  /** Stand beside the anchor (a submenu), its first row level with it, rather than above or below. */
  beside?: boolean
  /** Stand at this point of the viewport (a context menu) rather than at the anchor. */
  at?: { x: number; y: number }
}

/** A ref for the chosen item of a row that scrolls: keeps it in sight as `value` changes, without scrolling the page. */
export function useInView(value: unknown): RefObject<HTMLButtonElement | null> {
  const item = useRef<HTMLButtonElement>(null)
  useIsoLayoutEffect(() => {
    const el = item.current
    const r = el?.parentElement
    if (!r || !el || r.scrollWidth <= r.clientWidth) return
    const box = r.getBoundingClientRect()
    const at = el.getBoundingClientRect()
    const pad = Number.parseFloat(getComputedStyle(r).scrollPaddingLeft) || 0 // room for what lies over the ends
    if (at.left < box.left + pad) r.scrollLeft += at.left - box.left - pad
    else if (at.right > box.right - pad) r.scrollLeft += at.right - box.right + pad
  }, [value])
  return item
}

/**
 * Positions `layer` next to `anchor` while `open`: the layer is shown in the top layer (`popover="manual"`), placed
 * with `position: fixed` through `--_fx` / `--_fy` (and `--_fw` with `matchWidth`; `--_fh` is the height free there), flipped to the other side when
 * it would leave the viewport, clamped horizontally, and kept in place on scroll and resize. It sets
 * `data-side="top|bottom"` (`left|right` with `beside`) for styling.
 */
export function useFloating(
  anchor: RefObject<HTMLElement | null>,
  layer: RefObject<HTMLElement | null>,
  open: boolean,
  { side = 'bottom', align = 'start', offset, matchWidth, beside, at }: FloatingOptions = {},
) {
  const { x, y } = at ?? {}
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
      const r = x === undefined || y === undefined ? a.getBoundingClientRect() : { x, y, width: 0, height: 0 }
      const { clientWidth: width, clientHeight: height } = document.documentElement
      if (matchWidth) l.style.setProperty('--_fw', `${r.width}px`)
      // The height it would like: a layer that scrolls (`max-height: var(--_fh)`) is measured whole.
      const tall = Math.max(l.offsetHeight, l.scrollHeight + l.offsetHeight - l.clientHeight)
      const size = { width: l.offsetWidth, height: tall }
      // Beside an item: past the edge of its card, the first row level with it. Both cards are padded alike.
      const pad = beside ? l.clientTop + parseFloat(getComputedStyle(l).paddingTop) || 0 : 0
      const spot = beside
        ? placeBeside(r, size, { width, height }, { ...options, offset: offset ?? 4 + pad, lift: pad })
        : placeFloating(r, size, { width, height }, options)
      // Above the anchor a layer cut to the room there starts at the top edge, so `y` needs no correction.
      l.style.setProperty('--_fx', `${Math.round(spot.x)}px`)
      l.style.setProperty('--_fy', `${Math.round(spot.y)}px`)
      l.style.setProperty('--_fh', `${Math.floor(spot.room)}px`)
      l.dataset.side = spot.side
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
  }, [open, side, align, offset, matchWidth, beside, x, y])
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
