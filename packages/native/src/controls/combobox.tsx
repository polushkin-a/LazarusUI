// RN twin of web/components/combobox — Combobox. As with Select, its list opens in the flow, under the field.
import { useRef, useState } from 'react'
import { Pressable, TextInput, type TextInputInstance, type TextInputProps, View, type ViewProps } from 'react-native'
import type { LabelsOf } from '@vessel-ui/core'
import { matchesText } from '@vessel-ui/core/internal'
import { useLabels } from '../theme/config'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, ui, useControlled, useMergedRef, useOpen, useT } from './base'
import { FieldBox, type FieldProps, inputWith, NO_OUTLINE } from './fieldbox'
import { OptionList, OptionSheet, type SelectOption } from './options'
import { boxStyle, handleProps, type StyleProps } from '../system'

const byText = (o: SelectOption, q: string) => matchesText(`${o.label} ${o.sub ?? ''}`, q)

/** A mouse press on the list or a button of the field (react-native-web) leaves focus in the field. */
const KEEP_FOCUS = {
  onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault(),
} as ViewProps

/**
 * Combobox: a field that filters its options as you type, for a list too long to scroll. Leaving it without a pick
 * puts the chosen label back; leaving it empty clears the value. Inside a ScrollView of yours, give that one
 * `keyboardShouldPersistTaps="handled"`, or the first tap on an option only hides the keyboard.
 */
export function Combobox({
  options,
  value: valueProp,
  defaultValue = '',
  onChange,
  filter = byText,
  onQuery,
  loading,
  allowCustom,
  hideClear,
  labels: own,
  open: openProp,
  defaultOpen,
  onOpenChange,
  label,
  placeholder,
  disabled,
  icon,
  required,
  helper,
  error,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: FieldProps & {
  options: SelectOption[]
  /** Value of the chosen option, `''` for none (controlled). Leave out for an uncontrolled field. */
  value?: string
  defaultValue?: string
  /** Fires with the chosen option's value, `''` when it is cleared. */
  onChange?: (v: string) => void
  /** Which options a typed text finds. Default: those with every typed word in the label or `sub`, in any case, with or
   * without accents. `false`: all of them, for options that arrive already filtered. */
  filter?: ((option: SelectOption, query: string) => boolean) | false
  /** Fires with the text as it is typed, and with `''` when the list closes. */
  onQuery?: (query: string) => void
  /** Shows "Loading…" in place of an empty list. */
  loading?: boolean
  /** Let the text itself be the value when it matches no option (a new tag). */
  allowCustom?: boolean
  /** Leave out ✕, which clears the value. */
  hideClear?: boolean
  /** Whether the list is open (controlled); leave out and the field keeps it itself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Its texts. */
  labels?: LabelsOf<'combobox'>
} & StyleProps) {
  const labels = useLabels('combobox', own)
  const t = useT(tp)
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  // The typed text; `null` while the field shows the chosen label.
  const [query, setQuery] = useState<string | null>(null)
  const [open, setOpen] = useOpen(openProp, defaultOpen, onOpenChange)
  const [focus, setFocus] = useState(false)
  const input = useRef<TextInputInstance>(null)
  // Options that come from a server change with every search: the chosen one is remembered.
  const known = useRef<SelectOption>(undefined)
  const current = options.find((o) => o.value === value) ?? (known.current?.value === value ? known.current : undefined)
  known.current = current
  const text = query ?? current?.label ?? (allowCustom ? value : '')
  const shown = query && filter ? options.filter((o) => filter(o, query)) : options
  const isOpen = open && !disabled

  const search = (q: string | null) => {
    if ((q ?? '') !== (query ?? '')) onQuery?.(q ?? '')
    setQuery(q)
  }
  const choose = (v: string) => {
    setOpen(false)
    search(null)
    if (v !== value) setValue(v)
  }
  /** What the typed text stands for when nothing was picked: an option of that name, nothing, or itself. */
  const settle = () => {
    if (query === null) return setOpen(false)
    const typed = query.trim()
    const same = options.find((o) => !o.disabled && o.label.toLowerCase() === typed.toLowerCase())
    if (typed === '') choose('')
    else if (same) choose(same.value)
    else choose(allowCustom ? typed : value)
  }
  const small = (name: string, size: number, title: string, onPress: () => void, turned?: boolean) => (
    <Pressable
      {...a11yProps({ label: title, state: turned === undefined ? undefined : { expanded: turned } }, disabled)}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={{ width: 26, height: 32, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={{ transform: [{ rotate: turned ? '180deg' : '0deg' }] }}>
        <Icon name={name} size={size} color={t.onVar} />
      </View>
    </Pressable>
  )
  return (
    <FieldBox
      {...{ t, label, required, helper, error, disabled, focus }}
      icon={icon ?? (query === null ? current?.icon : undefined)}
      onPress={() => input.current?.focus()}
      endPad={6}
      box={boxStyle(box)}
      handle={handleProps(box)}
      end={
        <View style={{ flexDirection: 'row' }} {...KEEP_FOCUS}>
          {!hideClear && !disabled && text
            ? small('close', 18, labels.clear, () => {
                choose('')
                input.current?.focus()
              })
            : null}
          {small(
            'expand_more',
            22,
            labels.open,
            () => {
              if (isOpen) settle()
              else setOpen(true)
            },
            isOpen,
          )}
        </View>
      }
      below={
        isOpen ? (
          <View style={{ marginTop: -7 }} {...KEEP_FOCUS}>
            <OptionSheet t={t}>
              <OptionList
                t={t}
                options={shown}
                value={value}
                onPick={(o) => choose(o.value)}
                empty={loading ? labels.loading : labels.empty}
              />
            </OptionSheet>
          </View>
        ) : undefined
      }
    >
      <TextInput
        ref={useMergedRef(input, inputRef)}
        {...inputWith(
          {
            role: 'combobox',
            value: text,
            placeholder,
            placeholderTextColor: t.onVar,
            autoCorrect: false,
            autoCapitalize: 'none',
            accessibilityLabel: label ?? placeholder,
            accessibilityHint: error ?? helper,
            ...ariaState({ disabled: !!disabled, expanded: isOpen }),
            editable: !disabled,
            onFocus: () => {
              setFocus(true)
              setOpen(true)
            },
            onBlur: () => {
              setFocus(false)
              settle()
            },
            // The list is closed after a pick, with focus still here: a press opens it again.
            onPressIn: () => setOpen(true),
            ...({ onClick: () => setOpen(true) } as TextInputProps),
            // Enter: the option typed in full, or the only one left (the text itself where that can be the value).
            onSubmitEditing: () => {
              const only = shown.length === 1 && query?.trim() && !allowCustom ? shown[0] : undefined
              if (only && !only.disabled) choose(only.value)
              else settle()
            },
            onChangeText: (q) => {
              search(q)
              setOpen(true)
            },
            style: { flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: t.on, ...NO_OUTLINE },
          },
          inputProps,
        )}
      />
    </FieldBox>
  )
}
