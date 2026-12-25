// RN twin of web/components/combobox — Combobox. As with Select, its list opens in the flow, under the field.
import { useLabels, useCombobox } from '@vessel-ui/core/react'
import { useRef, useState } from 'react'
import { Pressable, TextInput, type TextInputInstance, type TextInputProps, View, type ViewProps } from 'react-native'
import type { LabelsOf } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, ui, useMergedRef, useT, px, sized } from './base'
import { FieldBox, type FieldProps, inputWith, BARE_INPUT } from './fieldbox'
import { OptionList, OptionSheet, type SelectOption } from './options'
import { boxStyle, handleProps, type StyleProps } from '../system'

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
  filter,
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
  readOnly,
  icon,
  size,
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
  const {
    value,
    current,
    query,
    text,
    found: shown,
    search,
    choose,
    settle,
    setOpen,
    open,
  } = useCombobox({
    ...{ options, value: valueProp, defaultValue, onChange, filter, onQuery, loading, allowCustom },
    ...{ open: openProp, defaultOpen, onOpenChange },
  })
  const [focus, setFocus] = useState(false)
  const input = useRef<TextInputInstance>(null)
  const locked = disabled || readOnly
  const isOpen = open && !locked

  const openList = () => {
    if (!locked) setOpen(true)
  }

  const small = (name: string, size: number, title: string, onPress: () => void, turned?: boolean) => (
    <Pressable
      {...a11yProps({ label: title, state: turned === undefined ? undefined : { expanded: turned } }, locked)}
      disabled={locked}
      hitSlop={6}
      onPress={onPress}
      style={sized(t, { width: 26, height: 32, alignItems: 'center', justifyContent: 'center' })}
    >
      <View style={{ transform: [{ rotate: turned ? '180deg' : '0deg' }] }}>
        <Icon name={name} size={px(t, size)} color={t.onVar} />
      </View>
    </Pressable>
  )
  return (
    <FieldBox
      {...{ t, label, required, helper, error, disabled, focus, size }}
      icon={icon ?? (query === null ? current?.icon : undefined)}
      onPress={() => input.current?.focus()}
      endPad={6}
      box={boxStyle(box)}
      handle={handleProps(box)}
      end={
        <View style={{ flexDirection: 'row' }} {...KEEP_FOCUS}>
          {!hideClear && !locked && text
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
          <View style={sized(t, { marginTop: -7 })} {...KEEP_FOCUS}>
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
            editable: !locked,
            onFocus: () => {
              setFocus(true)
              openList()
            },
            onBlur: () => {
              setFocus(false)
              settle()
            },
            // The list is closed after a pick, with focus still here: a press opens it again.
            onPressIn: openList,
            ...({ onClick: openList } as TextInputProps),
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
            style: sized(t, { flex: 1, minWidth: 0, ...ui(400), fontSize: 14, color: t.on, ...BARE_INPUT }),
          },
          inputProps,
        )}
      />
    </FieldBox>
  )
}
