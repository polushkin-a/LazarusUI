'use client'
// Avatar: a person's picture, or their initials, or a person glyph — with an optional presence dot. AvatarGroup:
// a row of them that overlap, the rest counted as "+3".
// Parts: .vsl-avatar[data-size][data-shape][data-tone] · __image · __initials · __icon · __status[data-status];
// .vsl-avatar-group · __more. Tokens: --vsl-avatar-size 40 (small 28, large 56) · --vsl-avatar-radius ·
// --vsl-avatar-bg · --vsl-avatar-fg · --vsl-avatar-ring (the gap around the dot and between stacked avatars) ·
// --vsl-avatar-overlap 8.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { initials } from '@unspoken/vessel-ui-core/internal'
import {
  Children,
  createContext,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type Ref,
  useContext,
  useRef,
  useState,
} from 'react'
import { useIsoLayoutEffect } from '../a11y'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, cx, type NativeProps, rootProps, type StyleProps, sc } from '../system'
import type { Tone } from './badge'
import './avatar.css'

/** A preset (`small` 28 · `default` 40 · `large` 56) or a number of pixels. */
export type AvatarSize = 'small' | 'default' | 'large' | number
export type AvatarShape = 'circle' | 'square'
export type AvatarStatus = 'online' | 'away' | 'busy' | 'offline'

/** What a group sets for the avatars inside it. */
const Group = createContext<{ size?: AvatarSize; shape?: AvatarShape }>({})

export interface AvatarProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  /** The person's name: the accessible name, and the initials shown without a picture. Without it the avatar is
   * decorative. */
  name?: string
  /** Picture URL. While it is missing or fails to load, the initials show. */
  src?: string
  /** Glyph shown when there is neither a picture nor a name. Default `person`. */
  icon?: IconSource
  size?: AvatarSize
  shape?: AvatarShape
  /** Colours of the initials and the glyph. Default `pc`. */
  tone?: Tone
  /** Presence dot. */
  status?: AvatarStatus
  /** Colour of the gap around the dot and between stacked avatars: that of the surface behind them. */
  ring?: string
  /** What a screen reader says for the dot. */
  labels?: LabelsOf<'avatar'>
  ref?: Ref<HTMLSpanElement>
}
export function Avatar({
  name,
  src,
  icon = 'person',
  size: sizeProp,
  shape: shapeProp,
  tone = 'pc',
  status,
  ring,
  labels: own,
  'aria-label': ariaLabel,
  ...props
}: AvatarProps) {
  const labels = useLabels('avatar', own)
  const group = useContext(Group)
  const size = sizeProp ?? group.size ?? 'default'
  const shape = shapeProp ?? group.shape ?? 'circle'
  // The URL that failed, not a flag: a new `src` gets its own try.
  const [failed, setFailed] = useState<string>()
  const img = useRef<HTMLImageElement>(null)
  // A picture in server-rendered HTML can fail before React listens for its error.
  useIsoLayoutEffect(() => {
    const el = img.current
    // no width can also be an SVG without a size of its own: `decode` tells
    if (src && el?.complete && el.naturalWidth === 0) el.decode().catch(() => setFailed(src))
  }, [src])
  const vars: CSSVars = {
    ...(typeof size === 'number' && { '--vsl-avatar-size': sc(size) }),
    ...(ring && { '--vsl-avatar-ring': ring }),
  }
  const { className, style, rest } = rootProps('vsl-avatar', props, vars)
  const letters = name ? initials(name) : ''
  const label = ariaLabel ?? [name, status && labels[status]].filter(Boolean).join(', ')
  return (
    <span
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      data-size={typeof size === 'number' ? undefined : size}
      data-shape={shape}
      data-tone={tone}
      {...rest}
      className={className}
      style={style}
    >
      {src && failed !== src ? (
        <img ref={img} className="vsl-avatar__image" src={src} alt="" onError={() => setFailed(src)} />
      ) : letters ? (
        <span className="vsl-avatar__initials">{letters}</span>
      ) : (
        <Icon className="vsl-avatar__icon" name={icon} filled />
      )}
      {status && <span className="vsl-avatar__status" data-status={status} />}
    </span>
  )
}

export interface AvatarGroupProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  children: ReactNode
  /** Show this many avatars and count the rest. */
  max?: number
  /** People there are in all, when more than the avatars given: they count into the rest. */
  total?: number
  /** Size and shape of every avatar in the group that sets none. */
  size?: AvatarSize
  shape?: AvatarShape
  /** Colour of the gap between the avatars: that of the surface behind them. */
  ring?: string
  /** `more` names the "+3". */
  labels?: LabelsOf<'avatarGroup'>
  ref?: Ref<HTMLDivElement>
}
export function AvatarGroup({
  children,
  max,
  total,
  size = 'default',
  shape = 'circle',
  ring,
  labels: own,
  ...props
}: AvatarGroupProps) {
  const labels = useLabels('avatarGroup', own)
  const all = Children.toArray(children).filter(isValidElement)
  const shown = max === undefined ? all : all.slice(0, Math.max(0, max))
  const more = Math.max(all.length, total ?? 0) - shown.length
  const { className, style, rest } = rootProps(
    'vsl-avatar-group',
    props,
    ring ? ({ '--vsl-avatar-ring': ring } as CSSVars) : undefined,
  )
  return (
    <Group.Provider value={{ size, shape }}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset groups form fields, not pictures */}
      <div role="group" {...rest} className={className} style={style}>
        {shown}
        {more > 0 && (
          <span
            className={cx('vsl-avatar', 'vsl-avatar-group__more')}
            role="img"
            aria-label={labels.more(more)}
            data-size={typeof size === 'number' ? undefined : size}
            data-shape={shape}
            data-tone="neutral"
            style={typeof size === 'number' ? ({ '--vsl-avatar-size': sc(size) } as CSSVars) : undefined}
          >
            <span className="vsl-avatar__initials">+{more}</span>
          </span>
        )}
      </div>
    </Group.Provider>
  )
}
