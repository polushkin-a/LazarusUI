// RN twins of web/components/connectedgroup and scrolltabs — ConnectedGroup, ScrollableTabs.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import { useState } from 'react'
import { Pressable, Text, View, type ViewStyle } from 'react-native'
import type { Theme, LabelsOf } from '@unspoken/vessel-ui-core'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, isRtl, pstate, Squish, ui, useT, rad, px, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { Strip, useStrip } from './strip'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface GroupOption {
  value: string
  label: string
  disabled?: boolean
}

/** Connected group: h52, 3px gaps, inner r8 / outer r26; the selected member grows (flex 1.45), turns --vsl-primary,
 * rounds fully and shows a check. */
export function ConnectedGroup({
  options,
  value: valueProp,
  defaultValue,
  onChange: onChangeProp,
  disabled,
  t: tp,
  ...frame
}: {
  options: GroupOption[]
  /** Controlled value; leave out (with `defaultValue`, else the first option) for an uncontrolled group. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  disabled?: boolean
  t?: Theme
} & ControlFrameProps &
  StyleProps) {
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChangeProp)
  const last = options.length - 1
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle, style, a11y }) => (
        <View
          accessibilityRole="radiogroup"
          {...ariaState({ disabled: !!disabled })}
          {...a11y}
          {...handle}
          style={[sized(t, { flexDirection: 'row', gap: 3, alignSelf: 'stretch', opacity: disabled ? 0.4 : 1 }), style]}
        >
          {options.map((o, i) => {
            const sel = o.value === value
            const outerL = i === 0 ? 26 : 8
            const outerR = i === last ? 26 : 8
            const fg = sel ? t.onPrimary : t.on
            return (
              <Squish
                grows
                key={o.value}
                scale={0.96}
                disabled={disabled || o.disabled}
                a11y={{ role: 'radio', state: { checked: sel } }}
                onPress={() => sel || onChange(o.value)}
                style={({ pressed, hovered }) =>
                  sized(t, {
                    flex: sel ? 1.45 : 1,
                    minWidth: 0,
                    minHeight: 52,
                    borderTopLeftRadius: rad(t, sel ? 26 : pressed ? 12 : outerL),
                    borderBottomLeftRadius: rad(t, sel ? 26 : pressed ? 12 : outerL),
                    borderTopRightRadius: rad(t, sel ? 26 : pressed ? 12 : outerR),
                    borderBottomRightRadius: rad(t, sel ? 26 : pressed ? 12 : outerR),
                    backgroundColor: sel ? t.primary : hovered ? t.s3 : t.s2,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    paddingHorizontal: 4,
                    opacity: o.disabled ? 0.4 : 1,
                  })
                }
              >
                {sel ? <Icon name="check" size={px(t, 19)} color={fg} /> : null}
                <Text
                  numberOfLines={2}
                  style={sized(t, { flexShrink: 1, textAlign: 'center', ...ui(700), fontSize: 14, color: fg })}
                >
                  {o.label}
                </Text>
              </Squish>
            )
          })}
        </View>
      )}
    </ControlFrame>
  )
}

export interface CatOption {
  value: string
  label: string
  disabled?: boolean
}

function ArrowBtn({
  t,
  side,
  label,
  onPress,
  track,
}: {
  t: Theme
  side: 'start' | 'end'
  label: string
  onPress: () => void
  /** The colour and the corners of the track it stands on. */
  track: Pick<ViewStyle, 'backgroundColor' | 'borderRadius'>
}) {
  const left = (side === 'start') !== isRtl()
  return (
    <Pressable
      {...a11yProps({ label })}
      onPress={onPress}
      style={{
        ...sized(t, {
          position: 'absolute',
          // A hair past the track, which cuts it off, and framed in its colour: no tab shows around the button.
          [side]: -1,
          top: -1,
          bottom: -1,
          zIndex: 2,
          width: 40,
          borderWidth: 4,
          backgroundColor: t.s3,
          alignItems: 'center',
          justifyContent: 'center',
          shadowOffset: { width: left ? 8 : -8, height: 0 },
          shadowOpacity: 1,
          shadowRadius: 6,
        }),
        // In one object with the rest of the shadow: react-native-web drops a shadow spread over two.
        shadowColor: track.backgroundColor,
        borderColor: track.backgroundColor,
        borderRadius: track.borderRadius,
      }}
    >
      <Icon name={left ? 'chevron_left' : 'chevron_right'} size={px(t, 20)} color={t.on} />
    </Pressable>
  )
}

/** Scrollable category tabs: a pill track that scrolls sideways, arrows at the ends while there's more. */
export function ScrollableTabs({
  options,
  value: valueProp,
  defaultValue,
  onChange: onChangeProp,
  step = 160,
  labels: own,
  t: tp,
  ...box
}: {
  options: CatOption[]
  /** Controlled value; leave out (with `defaultValue`, else the first tab) for uncontrolled tabs. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** How far an arrow scrolls. Default 160. */
  step?: number
  /** Its texts. */
  labels?: LabelsOf<'scrollableTabs'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('scrollableTabs', own)
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChangeProp)
  // Which sides have more tabs past them, as seen: right to left the row starts on the right.
  const [more, setMore] = useState({ left: false, right: false })
  const strip = useStrip(
    value,
    ({ x, view, content }) => {
      const [left, right] = [x > 4, x < content - view - 4]
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }))
    },
    px(t, 40),
  )
  const rtl = isRtl()
  const [start, end] = rtl ? [more.right, more.left] : [more.left, more.right]
  const on = rtl ? -step : step
  const look = boxStyle(box)
  const track = {
    backgroundColor: look.backgroundColor ?? t.s2,
    borderRadius: look.borderRadius ?? px(t, rad(t, 20)),
  }
  return (
    // A tab that scrolls away, and the fade of an arrow, end where the round end does.
    <View
      {...handleProps(box)}
      style={[{ position: 'relative', alignSelf: 'stretch', overflow: 'hidden', ...track }, look]}
    >
      {start ? (
        <ArrowBtn t={t} side="start" label={labels.scrollBack} track={track} onPress={() => strip.scrollBy(-on)} />
      ) : null}
      <View accessibilityRole="tablist" style={sized(t, { paddingHorizontal: 3 })}>
        <Strip strip={strip} style={sized(t, { paddingVertical: 3, gap: 4 })}>
          {options.map((o) => {
            const sel = o.value === value
            return (
              <Pressable
                key={o.value}
                {...strip.item(o.value)}
                {...a11yProps({ role: 'tab', state: { selected: sel } }, o.disabled)}
                disabled={o.disabled}
                onPress={() => sel || onChange(o.value)}
                style={(s) =>
                  sized(t, {
                    minHeight: 32,
                    paddingHorizontal: 12,
                    borderRadius: rad(t, 16),
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: sel ? t.pc : pstate(s).hovered ? t.s3 : 'transparent',
                    opacity: o.disabled ? 0.4 : 1,
                  })
                }
              >
                {(s) => {
                  const fg = sel ? t.onPc : pstate(s).hovered ? t.on : t.onVar
                  return <Text style={sized(t, { ...ui(sel ? 700 : 600), fontSize: 13.5, color: fg })}>{o.label}</Text>
                }}
              </Pressable>
            )
          })}
        </Strip>
      </View>
      {end ? (
        <ArrowBtn t={t} side="end" label={labels.scrollForward} track={track} onPress={() => strip.scrollBy(on)} />
      ) : null}
    </View>
  )
}
