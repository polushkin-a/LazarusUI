import { useState } from 'react'
import { matchesText } from '../search'
import { useControlled, useOpen } from './controlled'

interface Option {
  value: string
  label: string
  sub?: string
  disabled?: boolean
}

const byText = (o: Option, q: string) => matchesText(`${o.label} ${o.sub ?? ''}`, q)

/** What a Combobox keeps: the chosen option, the typed text with what it finds, and whether the list is open. */
export function useCombobox<O extends Option>({
  options,
  value: valueProp,
  defaultValue = '',
  onChange,
  filter = byText,
  onQuery,
  allowCustom,
  loading,
  open: openProp,
  defaultOpen,
  onOpenChange,
  off,
}: {
  options: O[]
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  filter?: ((option: O, query: string) => boolean) | false
  onQuery?: (query: string) => void
  allowCustom?: boolean
  loading?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Disabled or read-only: nothing opens. */
  off?: boolean
}) {
  const [value, setValue, resetValue] = useControlled(valueProp, defaultValue, onChange)
  const [query, setQuery] = useState<string | null>(null)
  const [open, setOpen] = useOpen(openProp, defaultOpen, onOpenChange, off)
  // Options that come from a server change with every search: the chosen one is remembered.
  const [known, setKnown] = useState<O>()
  const listed = options.find((o) => o.value === value)
  const current = listed ?? (known?.value === value ? known : undefined)
  if (current !== known) setKnown(current)

  const search = (q: string | null) => {
    if ((q ?? '') !== (query ?? '')) onQuery?.(q ?? '')
    setQuery(q)
  }
  const choose = (v: string) => {
    setOpen(false)
    search(null)
    if (v !== value) setValue(v)
  }
  // What the typed text stands for when nothing was picked: an option of that name, nothing, or itself.
  const typed = query?.trim()
  const named = () => options.find((o) => !o.disabled && o.label.toLowerCase() === typed?.toLowerCase())?.value
  const match = typed ? (named() ?? (allowCustom ? typed : undefined)) : typed === '' ? '' : value
  // An unmatched query restores the selection on blur but cannot fill a required field.
  const now = match ?? value
  return {
    value,
    /** The value as it would be on Enter: a form may be sent while the text is being typed. */
    now,
    missing: !match,
    /** The chosen option. */
    current,
    /** The typed text; `null` while the field shows the chosen label. */
    query,
    // A value that is no option shows as it is: the form submits it too. While options load it may still get a label.
    text: query ?? current?.label ?? (loading && !allowCustom ? '' : value),
    /** The options the typed text finds. */
    found: query && filter ? options.filter((o) => filter(o, query)) : options,
    open,
    setOpen,
    search,
    choose,
    /** Makes a value of the typed text. */
    settle: () => (query === null ? setOpen(false) : choose(now)),
    reset: () => {
      search(null)
      setOpen(false)
      resetValue()
    },
  }
}
