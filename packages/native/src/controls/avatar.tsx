// RN twin of web/components/avatar — Avatar, AvatarGroup.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { Children, createContext, isValidElement, type ReactNode, useContext, useState } from 'react'
import { Image, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { initials } from '@unspoken/vessel-ui-core/internal'
import { Icon, type IconSource } from '../icons/Icon'
import { mono, rad, ui, useT, px, sized } from './base'
import { type Tone, tones } from './tones'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** A preset (`small` 28 · `default` 40 · `large` 56) or a number of points. */
export type AvatarSize = 'small' | 'default' | 'large' | number
export type AvatarShape = 'circle' | 'square'
export type AvatarStatus = 'online' | 'away' | 'busy' | 'offline'
const SIZE = { small: 28, default: 40, large: 56 }

/** What a group sets for the avatars inside it. */
const Group = createContext<{ size?: AvatarSize; shape?: AvatarShape; ring?: string; stacked?: boolean }>({})

const frame = (t: Theme, size: AvatarSize, shape: AvatarShape) => {
  const d = typeof size === 'number' ? size : SIZE[size]
  return { d, radius: shape === 'circle' ? d / 2 : rad(t, d * 0.3) }
}

/** Avatar: a person's picture, or their initials, or a person glyph — with an optional presence dot. */
export function Avatar({
  name,
  src,
  icon = 'person',
  size: sizeProp,
  shape: shapeProp,
  tone = 'pc',
  status,
  labels: own,
  'aria-hidden': hidden,
  ring: ringProp,
  t: tp,
  ...box
}: {
  /** The person's name: the accessible name, and the initials shown without a picture. Without it the avatar is
   * decorative. */
  name?: string
  /** Picture URL. While it is missing or fails to load, the initials show. */
  src?: string
  /** Glyph shown when there is neither a picture nor a name. */
  icon?: IconSource
  size?: AvatarSize
  shape?: AvatarShape
  /** Colours of the initials and the glyph. */
  tone?: Tone
  /** Presence dot. */
  status?: AvatarStatus
  /** What a screen reader says for the dot. */
  labels?: LabelsOf<'avatar'>
  /** Decorative: for an avatar next to the written name. */
  'aria-hidden'?: boolean
  /** Colour of the gap around the dot: the surface the avatar lies on. Default `t.bg`. */
  ring?: string
  t?: Theme
} & StyleProps) {
  const labels = useLabels('avatar', own)
  const t = useT(tp)
  const group = useContext(Group)
  const { d, radius } = frame(t, sizeProp ?? group.size ?? 'default', shapeProp ?? group.shape ?? 'circle')
  // The URL that failed, not a flag: a new `src` gets its own try.
  const [failed, setFailed] = useState<string>()
  const c = tones(t)[tone]
  const ring = ringProp ?? group.ring ?? t.bg
  const letters = name ? initials(name) : ''
  const label = hidden ? '' : [name, status && labels[status]].filter(Boolean).join(', ')
  const dot = d * 0.28
  const out = radius < d / 2 ? -d * 0.06 : 0
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label || undefined}
      aria-hidden={!label}
      {...handleProps(box)}
      style={[
        sized(t, {
          width: d,
          height: d,
          borderRadius: radius,
          backgroundColor: c.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }),
        group.stacked ? { boxShadow: `0 0 0 2px ${ring}` } : null,
        boxStyle(box),
      ]}
    >
      {src && failed !== src ? (
        <Image
          source={{ uri: src }}
          onError={() => setFailed(src)}
          style={sized(t, { width: '100%', height: '100%', borderRadius: radius })}
        />
      ) : letters ? (
        <Text allowFontScaling={false} style={{ ...ui(700), fontSize: px(t, d * 0.38), color: c.fg }}>
          {letters}
        </Text>
      ) : (
        <Icon name={icon} filled size={px(t, d * 0.58)} color={c.fg} />
      )}
      {status ? (
        <View
          style={sized(t, {
            position: 'absolute',
            end: out,
            bottom: out,
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: { online: t.ok, away: t.warn, busy: t.crit, offline: ring }[status],
            // A hollow ring: told apart without its colour.
            borderWidth: status === 'offline' ? 2 : 0,
            borderColor: t.onVar,
            boxShadow: `0 0 0 2px ${ring}`,
          })}
        />
      ) : null}
    </View>
  )
}

/** AvatarGroup: a row of avatars that overlap, the rest counted as "+3". */
export function AvatarGroup({
  children,
  max,
  total,
  size = 'default',
  shape = 'circle',
  labels: own,
  ring,
  t: tp,
  ...box
}: {
  children: ReactNode
  /** Show this many avatars and count the rest. */
  max?: number
  /** People there are in all, when more than the avatars given: they count into the rest. */
  total?: number
  /** Size and shape of every avatar in the group that sets none. */
  size?: AvatarSize
  shape?: AvatarShape
  /** `more` names the "+3". */
  labels?: LabelsOf<'avatarGroup'>
  /** Colour of the gap between the avatars: the surface they lie on. Default `t.bg`. */
  ring?: string
  t?: Theme
} & StyleProps) {
  const labels = useLabels('avatarGroup', own)
  const t = useT(tp)
  const all = Children.toArray(children).filter(isValidElement)
  const shown = max === undefined ? all : all.slice(0, Math.max(0, max))
  const more = Math.max(all.length, total ?? 0) - shown.length
  const { d, radius } = frame(t, size, shape)
  return (
    <Group.Provider value={{ size, shape, ring, stacked: true }}>
      <View
        {...handleProps(box)}
        style={[{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' }, boxStyle(box)]}
      >
        {shown.map((c, i) => (
          <View key={c.key} style={sized(t, { marginStart: i ? -8 : 0 })}>
            {c}
          </View>
        ))}
        {more > 0 ? (
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={labels.more(more)}
            style={sized(t, {
              marginStart: shown.length ? -8 : 0,
              width: d,
              height: d,
              borderRadius: radius,
              backgroundColor: t.s3,
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 0 0 2px ${ring ?? t.bg}`,
            })}
          >
            {/* the mark keeps the plus before the number in a right-to-left layout */}
            <Text
              allowFontScaling={false}
              style={{ ...mono(700), fontSize: px(t, d * 0.32), color: t.onVar }}
            >{`\u200E+${more}`}</Text>
          </View>
        ) : null}
      </View>
    </Group.Provider>
  )
}
