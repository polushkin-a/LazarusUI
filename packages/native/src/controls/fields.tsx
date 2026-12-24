// RN twin of web/components/fields — FieldLabel, FieldText, Toggle (+ the bare Switch track), Check,
// MultiSelect, Note, IconGrid.
import { useLabels } from '@vessel-ui/core/react'
import { useState } from 'react'
import { Animated, Image, Pressable, Text, TextInput, type TextInputInstance, View, type ViewStyle } from 'react-native'
import type { Theme, LabelsOf } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, mono, type PState, pstate, ui, useT, rad } from './base'
import { type InputProps, inputWith, NO_OUTLINE } from './fieldbox'
import { useSprung } from './motion'
import { boxStyle, type HandleProps, handleProps, splitBox, type StyleProps } from '../system'

/** Section label (12.5/700 on-var) + an optional right-aligned kind tag. */
export function FieldLabel({ label, kind, t: tp, ...box }: { label: string; kind?: string; t?: Theme } & StyleProps) {
  const t = useT(tp)
  return (
    <View {...handleProps(box)} style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, boxStyle(box)]}>
      <Text style={{ ...ui(700), fontSize: 12.5, color: t.onVar }}>{label}</Text>
      {kind ? <Text style={{ marginLeft: 'auto', ...mono(400), fontSize: 11, color: t.onVar }}>{kind}</Text> : null}
    </View>
  )
}

/** A 44px --vsl-s2 text pill (the DOM's styled <input>). RN takes `onChangeText` instead of an input event. */
export function FieldText({
  value,
  placeholder,
  'aria-label': ariaLabel = placeholder,
  onChangeText,
  inputProps,
  t: tp,
  ...box
}: {
  value: string
  placeholder?: string
  /** Its name. Default: the placeholder. */
  'aria-label'?: string
  onChangeText?: (v: string) => void
  /** Everything else for the text input (`keyboardType`, `autoComplete`, `onSubmitEditing`, …). */
  inputProps?: InputProps
  t?: Theme
} & Omit<StyleProps, 'ref'> &
  HandleProps<TextInputInstance>) {
  const t = useT(tp)
  const [focus, setFocus] = useState(false)
  return (
    <TextInput
      {...handleProps(box)}
      {...inputWith(
        {
          value,
          placeholder,
          accessibilityLabel: ariaLabel,
          placeholderTextColor: t.onVar,
          onChangeText,
          onFocus: () => setFocus(true),
          onBlur: () => setFocus(false),
        },
        inputProps,
      )}
      style={[
        {
          height: 44,
          borderRadius: rad(t, 14),
          backgroundColor: t.s2,
          paddingHorizontal: 12,
          borderWidth: 2,
          borderColor: focus ? t.primary : 'transparent',
          ...ui(500),
          fontSize: 14,
          color: t.on,
          alignSelf: 'stretch',
          ...NO_OUTLINE,
        },
        boxStyle(box),
        inputProps?.style,
      ]}
    />
  )
}

// Knob per swell (rest / hover / pressed), canon §13: off 16 → 20 → 24, on 24 → 24 → 28; x is the visual left.
const KNOB = { off: [16, 20, 24], on: [24, 24, 28] } as const
const KNOB_X = { off: [8, 6, 4], on: [24, 24, 22] } as const

/** The 52×32 switch track: knob 16 off → 24 on, sliding on a spring and swelling on hover / press. */
function SwitchTrack({
  t,
  active,
  swell = 0,
  paint,
}: {
  t: Theme
  active: boolean
  swell?: 0 | 1 | 2
  paint?: ViewStyle
}) {
  const at = active ? 'on' : 'off'
  const size = useSprung(KNOB[at][swell])
  // the 2px border sits inside the box, so the padding-box x is the visual x − 2
  const left = useSprung(KNOB_X[at][swell] - 2)
  return (
    <View
      style={[
        {
          width: 52,
          height: 32,
          borderRadius: rad(t, 16),
          backgroundColor: active ? t.primary : t.s3,
          // A constant 2px border (primary when on = invisible) keeps the knob's box fixed: x 8 → 24 visually.
          borderWidth: 2,
          borderColor: active ? t.primary : t.outline,
          justifyContent: 'center',
        },
        paint,
      ]}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left,
          width: size,
          height: size,
          borderRadius: rad(t, 14),
          backgroundColor: active ? t.onPrimary : t.onVar,
        }}
      />
    </View>
  )
}

const swellOf = (s: PState): 0 | 1 | 2 => (s.pressed ? 2 : s.hovered ? 1 : 0)

/** A bare switch (RN extra — the DOM has it only inside Toggle). Static without `onChange`. The track is always
 * 52×32: sizes and margins place it, the rest of `style` paints it. */
export function Switch({
  on,
  onChange,
  disabled,
  t: tp,
  ...box
}: {
  on: boolean
  onChange?: (on: boolean) => void
  disabled?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const { place, paint } = splitBox(box)
  if (!onChange)
    return (
      <View {...handleProps(box)} style={place}>
        <SwitchTrack t={t} active={on} paint={paint} />
      </View>
    )
  return (
    <Pressable
      {...a11yProps({ role: 'switch', state: { checked: on } }, disabled)}
      disabled={disabled}
      onPress={() => onChange(!on)}
      {...handleProps(box)}
      style={[{ opacity: disabled ? 0.38 : 1 }, place]}
    >
      {(s) => <SwitchTrack t={t} active={on} swell={disabled ? 0 : swellOf(pstate(s))} paint={paint} />}
    </Pressable>
  )
}

/** Toggle row: title/sub on the left, the switch on the right; `card` wraps it in an --vsl-s2 panel. */
export function Toggle({
  title,
  sub,
  on,
  onChange,
  disabled,
  card,
  t: tp,
  ...box
}: {
  title: string
  sub?: string
  on: boolean
  /** Fires with the new state. */
  onChange: (on: boolean) => void
  disabled?: boolean
  card?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <Pressable
      {...a11yProps({ role: 'switch', label: sub ? `${title}, ${sub}` : title, state: { checked: on } }, disabled)}
      disabled={disabled}
      onPress={() => onChange(!on)}
      {...handleProps(box)}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: card ? 14 : 12,
          minHeight: card ? 60 : 44,
          opacity: disabled ? 0.45 : 1,
          alignSelf: 'stretch',
          ...(card
            ? {
                backgroundColor: t.s2,
                borderRadius: rad(t, 18),
                paddingVertical: 10,
                paddingLeft: 16,
                paddingRight: 12,
              }
            : null),
        },
        boxStyle(box),
      ]}
    >
      {(s) => (
        <>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ ...ui(card ? 700 : 600), fontSize: 14, color: t.on }}>{title}</Text>
            {sub ? <Text style={{ ...ui(400), fontSize: 12, color: t.onVar }}>{sub}</Text> : null}
          </View>
          <SwitchTrack t={t} active={on} swell={disabled ? 0 : swellOf(pstate(s))} />
        </>
      )}
    </Pressable>
  )
}

/** Checkbox: 22×22·r6, an outline ring → --vsl-primary fill + check; `mixed` shows a bar; `required` rings
 * --vsl-crit. */
export function Check({
  on,
  mixed,
  required,
  t: tp,
  ...box
}: { on: boolean; mixed?: boolean; required?: boolean; t?: Theme } & StyleProps) {
  const t = useT(tp)
  const fill = on || !!mixed
  return (
    <View
      {...handleProps(box)}
      style={[
        {
          width: 22,
          height: 22,
          borderRadius: rad(t, 6),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: fill ? t.primary : 'transparent',
          borderWidth: fill ? 0 : 2,
          borderColor: required ? t.crit : t.onVar,
        },
        boxStyle(box),
      ]}
    >
      {mixed || on ? <Icon name={mixed ? 'remove_bold' : 'check_bold'} size={17} color={t.onPrimary} /> : null}
    </View>
  )
}

export interface MultiOption {
  value: string
  label: string
  sub?: string
  current?: boolean
}

/** MultiSelect: an --vsl-s2 card with a "Select all" header row + checkbox item rows. */
export function MultiSelect({
  options,
  value: selected,
  onChange,
  labels: own,
  t: tp,
  ...box
}: {
  options: MultiOption[]
  /** Selected values. */
  value: string[]
  /** Fires with the whole new selection — after a row flips, or after "Select all" (clears all when all are on). */
  onChange: (value: string[]) => void
  /** `count` is the right side of the header row. */
  labels?: LabelsOf<'multiSelect'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('multiSelect', own)
  const t = useT(tp)
  const all = options.length > 0 && options.every((i) => selected.includes(i.value))
  const some = options.some((i) => selected.includes(i.value))
  return (
    <View
      {...handleProps(box)}
      style={[
        { borderRadius: rad(t, 16), backgroundColor: t.s2, paddingVertical: 4, alignSelf: 'stretch' },
        boxStyle(box),
      ]}
    >
      <Pressable
        {...a11yProps({ role: 'checkbox', state: { checked: all ? true : some ? 'mixed' : false } })}
        onPress={() => onChange(all ? [] : options.map((i) => i.value))}
        style={{
          minHeight: 44,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 14,
          borderBottomWidth: 1,
          borderBottomColor: t.outline,
        }}
      >
        <Check t={t} on={all} mixed={some && !all} />
        <Text style={{ ...ui(700), fontSize: 14, color: t.on }}>{labels.all}</Text>
        <Text style={{ marginLeft: 'auto', ...mono(400), fontSize: 12, color: t.onVar }}>
          {labels.count(options.filter((i) => selected.includes(i.value)).length, options.length)}
        </Text>
      </Pressable>
      {options.map((i) => (
        <Pressable
          key={i.value}
          {...a11yProps({ role: 'checkbox', state: { checked: selected.includes(i.value) } })}
          onPress={() =>
            onChange(selected.includes(i.value) ? selected.filter((s) => s !== i.value) : [...selected, i.value])
          }
          style={(s) => ({
            minHeight: 52,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 14,
            backgroundColor: pstate(s).hovered ? t.s3 : 'transparent',
          })}
        >
          <Check t={t} on={selected.includes(i.value)} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ ...ui(600), fontSize: 14, color: t.on }}>{i.label}</Text>
            {i.sub ? <Text style={{ ...ui(400), fontSize: 11.5, color: t.onVar }}>{i.sub}</Text> : null}
          </View>
          {i.current ? (
            <Text
              style={{
                ...ui(700),
                fontSize: 11,
                color: t.ok,
                backgroundColor: t.okC,
                paddingVertical: 2,
                paddingHorizontal: 8,
                borderRadius: rad(t, 8),
                overflow: 'hidden',
              }}
            >
              {labels.inUse}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  )
}

export type NoteTone = 'info' | 'warn' | 'ok' | 'crit'

/** Note: a tinted info / warn / ok row with a leading icon. */
export function Note({
  tone = 'info',
  icon,
  children,
  t: tp,
  ...box
}: {
  tone?: NoteTone
  icon?: IconSource
  children: React.ReactNode
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const c = {
    info: { bg: t.s2, fg: t.onVar, icon: 'info' },
    warn: { bg: t.warnC, fg: t.warn, icon: 'warning' },
    ok: { bg: t.okC, fg: t.ok, icon: 'check_circle' },
    crit: { bg: t.critC, fg: t.crit, icon: 'error' },
  }[tone]
  return (
    <View
      {...handleProps(box)}
      style={[
        {
          flexDirection: 'row',
          gap: 8,
          alignItems: 'flex-start',
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderRadius: rad(t, 14),
          backgroundColor: c.bg,
          alignSelf: 'stretch',
        },
        boxStyle(box),
      ]}
    >
      <Icon name={icon ?? c.icon} filled size={17} color={c.fg} />
      <Text style={{ flex: 1, ...ui(400), fontSize: 12.5, lineHeight: 18, color: c.fg }}>{children}</Text>
    </View>
  )
}

/** IconGrid: 6 square cells; rest r12 → selected r14 (--vsl-pc + 2px --vsl-primary ring); a dashed upload cell. */
export function IconGrid({
  icons,
  value,
  onChange,
  onUpload,
  labels: own,
  disabledIcons,
  image,
  t: tp,
  ...box
}: {
  /** Names of icons: a name is also the cell's value and accessible name. */
  icons: string[]
  value: string
  onChange: (n: string) => void
  onUpload?: () => void
  /** `upload` names the upload cell. */
  labels?: LabelsOf<'iconGrid'>
  disabledIcons?: string[]
  /** A leading image cell (e.g. the app's own icon), selected on its own flag. */
  image?: { src: string; title: string; selected: boolean; onSelect: () => void }
  t?: Theme
} & StyleProps) {
  const labels = useLabels('iconGrid', own)
  const t = useT(tp)
  const [w, setW] = useState(0)
  const cell = w ? (w - 8 * 5) / 6 : 0
  return (
    <View accessibilityRole="radiogroup" {...handleProps(box)} style={[{ alignSelf: 'stretch' }, boxStyle(box)]}>
      {/* the cells fill this row, whatever padding or border the caller puts on the root */}
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
      >
        {cell > 0 && image ? (
          <Pressable
            {...a11yProps({ role: 'radio', label: image.title, state: { checked: image.selected } })}
            onPress={image.onSelect}
            style={(s) => ({
              width: cell,
              height: cell,
              borderRadius: rad(t, image.selected ? 14 : 12),
              backgroundColor: image.selected ? t.pc : pstate(s).hovered ? t.s3 : t.s2,
              borderWidth: image.selected ? 2 : 0,
              borderColor: t.primary,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <Image
              source={{ uri: image.src }}
              resizeMode="contain"
              style={{ width: 30, height: 30, borderRadius: rad(t, 8) }}
            />
          </Pressable>
        ) : null}
        {cell > 0 &&
          icons.map((n) => {
            const sel = n === value
            const dis = disabledIcons?.includes(n)
            return (
              <Pressable
                key={n}
                {...a11yProps({ role: 'radio', label: n, state: { checked: sel } }, dis)}
                disabled={dis}
                onPress={() => onChange(n)}
                style={(s) => ({
                  width: cell,
                  height: cell,
                  borderRadius: rad(t, sel ? 14 : 12),
                  backgroundColor: sel ? t.pc : !dis && pstate(s).hovered ? t.s3 : t.s2,
                  borderWidth: sel ? 2 : 0,
                  borderColor: t.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: dis ? 0.4 : 1,
                })}
              >
                <Icon name={n} filled={sel} size={22} color={sel ? t.onPc : dis ? t.onVar : t.on} />
              </Pressable>
            )
          })}
        {cell > 0 && onUpload ? (
          <Pressable
            {...a11yProps({ label: labels.upload })}
            onPress={onUpload}
            style={(s) => ({
              width: cell,
              height: cell,
              borderRadius: rad(t, 12),
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: pstate(s).hovered ? t.primary : t.outline,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            {(s) => <Icon name="add_photo_alternate" size={22} color={pstate(s).hovered ? t.on : t.onVar} />}
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}
