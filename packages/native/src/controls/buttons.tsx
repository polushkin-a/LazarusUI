// RN twin of web/components/buttons — Button, IconButton, Fab.
import { Animated, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { type PState, Squish, ui, useT, rad, px, sized } from './base'
import { useLoop } from './motion'
import type { StyleProps } from '../system'

export type BtnVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'danger'
export type BtnSize = 'default' | 'medium' | 'small'

const SIZE: Record<BtnSize, { h: number; r: number; pr: number; fs: number; pad: number; icon: number }> = {
  default: { h: 48, r: 24, pr: 14, fs: 15, pad: 22, icon: 18 },
  medium: { h: 40, r: 20, pr: 12, fs: 14, pad: 18, icon: 18 },
  small: { h: 32, r: 16, pr: 10, fs: 13, pad: 14, icon: 18 },
}

function colors(t: Theme, v: BtnVariant, { hovered, pressed }: PState): { bg: string; fg: string; ring?: string } {
  const wash = pressed ? t.s3 : hovered ? t.s2 : 'transparent'
  switch (v) {
    case 'filled':
      return { bg: t.primary, fg: t.onPrimary }
    case 'tonal':
      return { bg: t.pc, fg: t.onPc }
    case 'outlined':
      return { bg: wash, fg: t.on, ring: t.outline }
    case 'text':
      return { bg: wash, fg: t.primary }
    case 'danger':
      return { bg: t.crit, fg: t.onStatus }
  }
}

/** The loading glyph: a square that liquid-morphs its corners (vslMorphBtn). */
function Spinner({ t, color }: { t: Theme; color: string }) {
  const v = useLoop(1600, true, false, 0, { native: true })
  const r = v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [px(t, 3), px(t, 6.5), px(t, 3)] })
  const rot = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] })
  return (
    <View style={sized(t, { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' })}>
      <Animated.View
        style={sized(t, {
          width: 13,
          height: 13,
          backgroundColor: color,
          borderRadius: r,
          transform: [{ rotate: rot }],
        })}
      />
    </View>
  )
}

export function Button({
  children,
  variant = 'filled',
  size = 'default',
  icon,
  iconEnd,
  iconSize,
  loading,
  block,
  disabled,
  onClick,
  'aria-expanded': expanded,
  t: tp,
  ...box
}: {
  children: React.ReactNode
  variant?: BtnVariant
  size?: BtnSize
  /** Leading icon: a name, a path or an element. */
  icon?: IconSource
  /** Trailing icon; gone while `loading`. */
  iconEnd?: IconSource
  /** Size of the icons in points. Default follows `size`. */
  iconSize?: number
  /** Swap the icons for a morphing spinner and stop taking presses. */
  loading?: boolean
  /** Stretch to the container's width. */
  block?: boolean
  disabled?: boolean
  onClick?: () => void
  /** Whether what the button opens is open. `Popover` and `MenuButton` set it. */
  'aria-expanded'?: boolean
  /** RN only: an explicit theme (else the nearest VesselProvider). */
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const s = SIZE[size]
  // Loading keeps the variant's colours: it only stops taking presses.
  const off = !!disabled
  return (
    <Squish
      box={box}
      disabled={off || loading}
      a11y={{ state: { busy: !!loading, expanded } }}
      onPress={onClick}
      style={(st) => {
        const c = colors(t, variant, st)
        // the outline takes room of its own here: it comes out of the padding, as the DOM's inset ring does
        const edge = c.ring && !off ? 1.5 : 0
        return sized(t, {
          minHeight: s.h,
          maxWidth: '100%',
          ...(block ? { alignSelf: 'stretch' } : null),
          paddingHorizontal: s.pad - edge,
          borderRadius: rad(t, st.pressed ? s.pr : s.r),
          backgroundColor: off ? (variant === 'text' ? 'transparent' : t.s2) : c.bg,
          borderWidth: edge,
          borderColor: c.ring,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: off ? 0.55 : 1,
        })
      }}
    >
      {(st) => {
        const fg = off ? t.onVar : colors(t, variant, st).fg
        return (
          <>
            {loading ? (
              <Spinner t={t} color={fg} />
            ) : icon ? (
              <Icon name={icon} size={iconSize ?? px(t, s.icon)} color={fg} />
            ) : null}
            <Text
              numberOfLines={1}
              style={sized(t, { flexShrink: 1, ...ui(700), fontSize: s.fs, letterSpacing: -0.15, color: fg })}
            >
              {children}
            </Text>
            {iconEnd && !loading ? <Icon name={iconEnd} size={iconSize ?? px(t, s.icon)} color={fg} /> : null}
          </>
        )
      }}
    </Squish>
  )
}

/** Icon button: 48 square, round at rest → r⅓ pressed; `selected` fills --vsl-pc, `tonal` sits on --vsl-s2. */
export function IconButton({
  icon,
  size = 48,
  iconSize,
  selected,
  tonal,
  disabled,
  title,
  onClick,
  'aria-expanded': expanded,
  t: tp,
  ...box
}: {
  icon: IconSource
  size?: number
  /** Default 18, with the theme's scale; a size of yours stays as it is. */
  iconSize?: number
  selected?: boolean
  tonal?: boolean
  disabled?: boolean
  /** Accessible name — an icon button has no visible text. */
  title?: string
  onClick?: () => void
  /** Whether what the button opens is open. `Popover` and `MenuButton` set it. */
  'aria-expanded'?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <Squish
      box={box}
      scale={0.92}
      disabled={disabled}
      a11y={{ label: title, state: { selected, expanded } }}
      onPress={onClick}
      style={({ pressed, hovered }) =>
        sized(t, {
          width: size,
          height: size,
          borderRadius: rad(
            t,
            pressed ? Math.round(size * 0.29) : selected ? Math.round(size / 3) : Math.round(size / 2),
          ),
          backgroundColor: pressed ? t.s3 : selected ? t.pc : tonal || hovered ? t.s2 : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : 1,
        })
      }
    >
      {({ pressed, hovered }) => (
        <Icon
          name={icon}
          size={iconSize ?? px(t, 18)}
          filled={selected}
          color={pressed ? t.on : selected ? t.onPc : hovered ? t.on : t.onVar}
        />
      )}
    </Squish>
  )
}

/** FAB: 56·r18 on --vsl-tc, rounds to r28 and squishes on press; with a `label` it is as wide as that. */
export function Fab({
  icon = 'add',
  label,
  iconSize,
  title,
  disabled,
  onClick,
  t: tp,
  ...box
}: {
  icon?: IconSource
  /** Words after the icon: an extended FAB. */
  label?: string
  /** Glyph size in points. Default 26 (scaled). */
  iconSize?: number
  /** Accessible name of a FAB without a `label`. */
  title?: string
  disabled?: boolean
  onClick?: () => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <Squish
      box={box}
      scale={0.92}
      disabled={disabled}
      a11y={{ label: title ?? label }}
      onPress={onClick}
      style={({ pressed }) =>
        sized(t, {
          ...(label ? { paddingHorizontal: 20, flexDirection: 'row', gap: 10 } : { width: 56 }),
          height: 56,
          borderRadius: rad(t, pressed ? 28 : 18),
          backgroundColor: t.tc,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : 1,
        })
      }
    >
      <Icon name={icon} size={iconSize ?? px(t, 26)} color={t.onTc} />
      {label ? (
        <Text numberOfLines={1} style={sized(t, { flexShrink: 1, ...ui(700), fontSize: 15, color: t.onTc })}>
          {label}
        </Text>
      ) : null}
    </Squish>
  )
}
