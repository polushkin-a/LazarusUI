import { useCallback, useEffect, useState } from 'react'
import { useLatest } from './latest'

/**
 * Controlled when `value` is given, else own state from `defaultValue`. `onChange` fires either way. The third item
 * goes back to `defaultValue`, for a form reset; a controlled value is the parent's to reset.
 */
export function useControlled<T>(
  value: T | undefined,
  defaultValue: T,
  onChange?: (v: T) => void,
): [T, (v: T) => void, () => void] {
  const [own, setOwn] = useState(defaultValue)
  const controlled = value !== undefined
  const set = useCallback(
    (v: T) => {
      if (!controlled) setOwn(v)
      onChange?.(v)
    },
    [controlled, onChange],
  )
  return [controlled ? value : own, set, () => setOwn(defaultValue)]
}

/** Whether a layer is open: `useControlled` that speaks up only when it changes. Its field is `off`: disabled or
 * read-only. Then nothing is open, and what was closes for good: it would open by itself once the field is on again,
 * and take the focus from wherever the user is by then. */
export function useOpen(
  open: boolean | undefined,
  defaultOpen = false,
  onOpenChange?: (open: boolean) => void,
  off = false,
) {
  const [on, set] = useControlled(open, defaultOpen, onOpenChange)
  const latest = useLatest(set)
  useEffect(() => {
    if (off && on) latest.current(false)
  }, [off, on, latest])
  return [on && !off, (v: boolean) => (v === on ? undefined : set(v))] as const
}
