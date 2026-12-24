import { useCallback, useState } from 'react'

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

/** Whether a layer is open: `useControlled` that speaks up only when it changes. */
export function useOpen(open: boolean | undefined, defaultOpen = false, onOpenChange?: (open: boolean) => void) {
  const [on, set] = useControlled(open, defaultOpen, onOpenChange)
  return [on, (v: boolean) => (v === on ? undefined : set(v))] as const
}
