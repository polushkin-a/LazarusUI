'use client'
// What makes a custom control a part of a `<form>`, as a native one is: it submits its value, goes back to its start
// value when the form is reset, and an empty required one stops the submission. Not part of the public API.
import { useLatest } from '@unspoken/vessel-ui-core/react'
import { type RefCallback, type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { useIsoLayoutEffect } from './a11y'
import { useMergedRef } from './system'

/** Calls `onReset` once the form of `field` was reset (and nobody prevented it). */
export function useFormReset(
  field: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  onReset: (() => void) | undefined,
) {
  const latest = useLatest(onReset)
  useEffect(() => {
    const root = field.current?.getRootNode()
    // The browser resets its own fields after the event, and a listener further up may still prevent it: wait for both.
    const heard = (e: Event) => {
      if (e.target === field.current?.form) setTimeout(() => e.defaultPrevented || latest.current?.())
    }
    root?.addEventListener('reset', heard)
    return () => root?.removeEventListener('reset', heard)
  }, [field, latest])
}

/** What the browser says of an empty required field, in its own language. */
const missing = () => {
  const empty = document.createElement('input')
  empty.required = true
  return empty.validationMessage
}

/** Tells the browser what is wrong with the text of `field`, or, with none, that nothing is: a form with such a text in
 * it isn't submitted, as with a native date field, and the browser says why. `lacking`: the field stands for no value.
 * The browser sees that for itself while there is no text in it, but takes a space, or a text that is no option or
 * number, for a value. */
export function useProblem(field: RefObject<HTMLInputElement | null>, problem = '', lacking = false) {
  const told = useRef('')
  useIsoLayoutEffect(() => {
    const el = field.current
    const now = problem || (lacking && el?.required && el.value ? missing() : '')
    if (now !== told.current) el?.setCustomValidity(now)
    told.current = now
  })
}

/** Whether a `<fieldset disabled>` around `el` disables it: any but one whose first legend it stands in. */
const offIn = (el: Element): boolean => {
  const set = el.closest('fieldset')
  if (!set) return false
  const legend = [...set.children].find((c) => c.tagName === 'LEGEND')
  if (set.disabled && !legend?.contains(el)) return true
  return !!set.parentElement && offIn(set.parentElement)
}

/**
 * Whether a control is disabled: by its own prop, or by a `<fieldset disabled>` around it, which the browser only
 * applies to its own controls. The second item is a ref for any element of the control.
 */
export function useDisabled(own?: boolean): [boolean, RefCallback<Element>] {
  const [around, setAround] = useState(false)
  const probe = useCallback((el: Element | null) => {
    if (!el) return
    const look = () => setAround(offIn(el))
    const watch = new MutationObserver(look)
    for (let set = el.closest('fieldset'); set; set = set.parentElement?.closest('fieldset') ?? null)
      watch.observe(set, { attributeFilter: ['disabled'] })
    look()
    return () => watch.disconnect()
  }, [])
  return [!!own || around, probe]
}

/** Hidden inputs that carry a custom control's value into a `<form>` submission, one per array item. `onReset` puts the
 * control back when the form is reset. */
export function FormValue({
  name,
  value,
  disabled,
  probe,
  onReset,
}: {
  name?: string
  value: string | number | readonly string[] | null | undefined
  disabled?: boolean
  /** The ref of the control's `useDisabled`. */
  probe?: RefCallback<Element>
  onReset?: () => void
}) {
  const field = useRef<HTMLInputElement>(null)
  const ref = useMergedRef(field, probe)
  useFormReset(field, onReset)
  const values = !name || value == null ? [] : Array.isArray(value) ? value : [String(value)]
  return (
    <>
      {/* With nothing to submit, an input without a name still tells which form the control is in. */}
      <input
        ref={ref}
        type="hidden"
        name={values.length ? name : undefined}
        value={values[0] ?? ''}
        disabled={disabled}
      />
      {values.slice(1).map((v, i) => (
        // Position keys: a list may repeat a value, and each copy is one more field in the submission.
        <input key={i} type="hidden" name={name} value={v} disabled={disabled} />
      ))}
    </>
  )
}

/** An unseen native checkbox behind a required control of ours: while it is off, the browser refuses to submit the form
 * and says so in its own words. It stands where it is rendered, so that the message points there. */
export function RequiredCheck({ on, disabled, focus }: { on: boolean; disabled?: boolean; focus?: () => void }) {
  return (
    <input
      className="vsl-required-check"
      type="checkbox"
      required
      checked={on}
      disabled={disabled}
      tabIndex={-1}
      aria-hidden="true"
      onChange={() => {}}
      onFocus={(e) => {
        if (focus) return focus()
        // The control it stands in has the tab stop.
        e.currentTarget.parentElement
          ?.querySelector<HTMLElement>('[tabindex="0"], button:not([tabindex]):not(:disabled)')
          ?.focus()
      }}
    />
  )
}
