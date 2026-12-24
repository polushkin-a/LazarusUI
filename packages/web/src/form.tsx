'use client'
// What makes a custom control a part of a `<form>`, as a native one is: it submits its value, goes back to its start
// value when the form is reset, and an empty required one stops the submission. Not part of the public API.
import { type RefObject, useEffect, useRef } from 'react'

/** Calls `onReset` once the form of `field` was reset (and nobody prevented it). */
export function useFormReset(
  field: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  onReset: (() => void) | undefined,
) {
  const latest = useRef(onReset)
  useEffect(() => {
    latest.current = onReset
  })
  useEffect(() => {
    const root = field.current?.getRootNode()
    // The browser resets its own fields after the event, and a listener further up may still prevent it: wait for both.
    const heard = (e: Event) => {
      if (e.target === field.current?.form) setTimeout(() => e.defaultPrevented || latest.current?.())
    }
    root?.addEventListener('reset', heard)
    return () => root?.removeEventListener('reset', heard)
  }, [field])
}

/** Hidden inputs that carry a custom control's value into a `<form>` submission, one per array item. `onReset` puts the
 * control back when the form is reset. */
export function FormValue({
  name,
  value,
  disabled,
  onReset,
}: {
  name?: string
  value: string | number | readonly string[] | null | undefined
  disabled?: boolean
  onReset?: () => void
}) {
  const field = useRef<HTMLInputElement>(null)
  useFormReset(field, onReset)
  const values = !name || value == null ? [] : Array.isArray(value) ? value : [String(value)]
  return (
    <>
      {/* With nothing to submit, an input without a name still tells which form the control is in. */}
      <input
        ref={field}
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

/** An unseen native checkbox behind a required one of ours: while it is off, the browser refuses to submit the form and
 * says so in its own words. It stands where it is rendered, so that the message points there. */
export function RequiredCheck({ on, disabled, focus }: { on: boolean; disabled?: boolean; focus: () => void }) {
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
      onFocus={focus}
    />
  )
}
