// RN twin of web/components/toggle — Toggle, and the bare Switch track.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { Animated, Pressable, Text, View, type ViewStyle } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { a11yProps, isRtl, type PState, pstate, ui, useT, rad, px, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { useSprung } from './motion'
import { handleProps, splitBox, type StyleProps } from '../system'

// Knob per swell (rest / hover / pressed): off 16 → 20 → 24, on 24 → 24 → 28.
const KNOB = { off: [16, 20, 24], on: [24, 24, 28] } as const
/** The knob as it is laid out: its size and its way are transforms, which a phone's UI thread runs. */
const FULL = 28
const WAY = 20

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
  const scale = useSprung(KNOB[at][swell] / FULL)
  const translateX = useSprung(active ? px(t, isRtl() ? -WAY : WAY) : 0)
  return (
    <View
      style={[
        sized(t, {
          width: 52,
          height: 32,
          borderRadius: rad(t, 16),
          backgroundColor: active ? t.primary : t.s3,
          // A constant 2px border (primary when on = invisible) keeps the knob's box fixed: x 8 → 24 visually.
          borderWidth: 2,
          borderColor: active ? t.primary : t.edge,
          justifyContent: 'center',
        }),
        paint,
      ]}
    >
      <Animated.View
        style={sized(t, {
          position: 'absolute',
          start: 0,
          width: FULL,
          height: FULL,
          borderRadius: rad(t, 14),
          backgroundColor: active ? t.onPrimary : t.onVar,
          transform: [{ translateX }, { scale }],
        })}
      />
    </View>
  )
}

const swellOf = (s: PState): 0 | 1 | 2 => (s.pressed ? 2 : s.hovered ? 1 : 0)

/** A bare switch (RN extra — the DOM has it only inside Toggle). Given `on` without `onChange` it is only a picture of
 * one. The track is always 52×32: sizes and margins place it, the rest of `style` paints it. */
export function Switch({
  on: onProp,
  defaultOn = false,
  onChange,
  disabled,
  'aria-label': label,
  t: tp,
  ...box
}: {
  /** Controlled state; leave out (with `defaultOn`) for an uncontrolled switch. */
  on?: boolean
  defaultOn?: boolean
  onChange?: (on: boolean) => void
  disabled?: boolean
  /** Its accessible name. */
  'aria-label'?: string
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [on, setOn] = useControlled(onProp, defaultOn, onChange)
  const { place, paint } = splitBox(box)
  if (!onChange && onProp !== undefined)
    return (
      <View {...handleProps(box)} style={place}>
        <SwitchTrack t={t} active={on} paint={paint} />
      </View>
    )
  return (
    <Pressable
      {...a11yProps({ role: 'switch', label, state: { checked: on } }, disabled)}
      disabled={disabled}
      onPress={() => setOn(!on)}
      {...handleProps(box)}
      style={[{ opacity: disabled ? 0.38 : 1 }, place]}
    >
      {(s) => <SwitchTrack t={t} active={on} swell={disabled ? 0 : swellOf(pstate(s))} paint={paint} />}
    </Pressable>
  )
}

/** Toggle row: label/sub on the left, the switch on the right; `card` wraps it in an --vsl-s2 panel. */
export function Toggle({
  label,
  sub,
  on: onProp,
  defaultOn = false,
  onChange,
  disabled,
  card,
  t: tp,
  ...frame
}: {
  /** The row's text, and the switch's accessible name. */
  label: string
  /** Second line under the label. */
  sub?: string
  /** Controlled state; leave out (with `defaultOn`) for an uncontrolled switch. */
  on?: boolean
  defaultOn?: boolean
  /** Fires with the new state. */
  onChange?: (on: boolean) => void
  disabled?: boolean
  card?: boolean
  t?: Theme
} & Pick<ControlFrameProps, 'error'> &
  StyleProps) {
  const t = useT(tp)
  const [on, setOn] = useControlled(onProp, defaultOn, onChange)
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle, style }) => (
        <Pressable
          {...a11yProps({ role: 'switch', label: sub ? `${label}, ${sub}` : label, state: { checked: on } }, disabled)}
          accessibilityHint={frame.error}
          disabled={disabled}
          onPress={() => setOn(!on)}
          {...handle}
          style={[
            sized(t, {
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
            }),
            style,
          ]}
        >
          {(s) => (
            <>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={sized(t, { ...ui(card ? 700 : 600), fontSize: 14, color: t.on })}>{label}</Text>
                {sub ? <Text style={sized(t, { ...ui(400), fontSize: 12, color: t.onVar })}>{sub}</Text> : null}
              </View>
              <SwitchTrack t={t} active={on} swell={disabled ? 0 : swellOf(pstate(s))} />
            </>
          )}
        </Pressable>
      )}
    </ControlFrame>
  )
}
