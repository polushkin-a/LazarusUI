// v2 buttons (canon: Ref - Components §01). Filled for the main action, tonal secondary, outlined/text
// low-emphasis, danger destructive. h48·r24·Onest700/15 default; medium h40·r20 dense; small h32·r16.
// Press squishes on a spring — corners square off, scale .94. Loading swaps a morphing glyph for the icon.
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from 'react'
import styled, { css } from 'styled-components'
import { Icon } from '../Icon'
import {
  type CSSVars,
  ftok,
  type NativeProps,
  rtok,
  type Size,
  type StyleProps,
  rootProps,
  sc,
  tok,
  toCss,
} from '../system'

type NativeButton = NativeProps<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'>

export type BtnVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'danger'
export type BtnSize = 'default' | 'medium' | 'small'

const SIZE: Record<BtnSize, { h: number; r: number; pr: number; fs: number; pad: number; icon: number }> = {
  default: { h: 48, r: 24, pr: 14, fs: 15, pad: 22, icon: 18 },
  medium: { h: 40, r: 20, pr: 12, fs: 14, pad: 18, icon: 18 },
  small: { h: 32, r: 16, pr: 10, fs: 13, pad: 14, icon: 17 },
}

const VARIANT: Record<BtnVariant, ReturnType<typeof css>> = {
  filled: css`
    background: var(--primary);
    color: var(--on-primary);
    &:hover {
      filter: brightness(1.08);
    }
  `,
  tonal: css`
    background: var(--pc);
    color: var(--on-pc);
    &:hover {
      filter: brightness(1.1);
    }
  `,
  outlined: css`
    background: transparent;
    color: var(--on);
    box-shadow: inset 0 0 0 1.5px var(--outline);
    &:hover {
      background: var(--s2);
    }
  `,
  text: css`
    background: transparent;
    color: var(--primary);
    &:hover {
      background: var(--s2);
    }
  `,
  danger: css`
    background: var(--crit);
    color: var(--on-status);
    &:hover {
      filter: brightness(1.08);
    }
  `,
}

const Base = styled.button<{ $v: BtnVariant; $s: BtnSize; $block?: boolean }>`
  height: ${(p) => tok('button-height', SIZE[p.$s].h)};
  padding: 0 ${(p) => tok('button-padding-x', SIZE[p.$s].pad)};
  border-radius: ${(p) => rtok('button-radius', SIZE[p.$s].r)};
  font-size: ${(p) => ftok('button-font-size', SIZE[p.$s].fs)};
  width: ${(p) => (p.$block ? '100%' : 'auto')};
  box-sizing: border-box;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${sc(8)};
  font-family: var(--lz-button-font-family, var(--font-ui));
  font-weight: var(--lz-button-font-weight, 700);
  letter-spacing: -0.01em;
  white-space: nowrap;
  cursor: pointer;
  ${(p) => VARIANT[p.$v]}
  transition:
    border-radius 0.36s var(--sp-fast),
    transform 0.36s var(--sp-fast),
    background-color 0.15s var(--fx),
    filter 0.15s var(--fx);
  &:active {
    transform: scale(0.94);
    border-radius: ${(p) => rtok('button-radius-pressed', SIZE[p.$s].pr)};
  }
  &:focus-visible {
    outline: none;
    box-shadow:
      ${(p) => (p.$v === 'outlined' ? 'inset 0 0 0 1.5px var(--outline),' : '')} 0 0 0 2px var(--s1),
      0 0 0 ${sc(4)} var(--primary);
  }
  &:disabled {
    cursor: default;
    opacity: 0.55;
    filter: none;
    transform: none;
    background: ${(p) => (p.$v === 'text' ? 'transparent' : 'var(--s2)')};
    color: var(--on-var);
    box-shadow: none;
  }
  /* Loading keeps the variant's colours (canon) — it only stops taking clicks. */
  &[aria-busy='true'] {
    pointer-events: none;
  }
`

const Spinner = styled.span`
  width: ${sc(18)};
  height: ${sc(18)};
  display: inline-grid;
  place-items: center;
  flex: none;
  & > span {
    width: ${sc(13)};
    height: ${sc(13)};
    background: currentColor;
    animation: lzMorphBtn 1.6s var(--sp-def) infinite;
  }
`

/** A theme colour role for `color`, or any CSS colour. */
export type ButtonColor = 'primary' | 'tertiary' | 'ok' | 'warn' | 'crit' | (string & {})
const ROLE: Record<string, [string, string]> = {
  primary: ['var(--primary)', 'var(--on-primary)'],
  tertiary: ['var(--tertiary)', 'var(--on-tertiary)'],
  ok: ['var(--ok)', 'var(--on-status)'],
  warn: ['var(--warn)', 'var(--on-status)'],
  crit: ['var(--crit)', 'var(--on-status)'],
}
// Tonal fill + ink per role: the theme's container pairs, which every palette keeps at AA contrast.
const TONAL: Record<string, [string, string]> = {
  primary: ['var(--pc)', 'var(--on-pc)'],
  tertiary: ['var(--tc)', 'var(--on-tc)'],
  ok: ['var(--ok-c)', 'var(--ok)'],
  warn: ['var(--warn-c)', 'var(--warn)'],
  crit: ['var(--crit-c)', 'var(--crit)'],
}
/** `color` / `textColor` → inline overrides for the variant's paint (filled: background + ink; others: ink). */
function paint(v: BtnVariant, color?: string, textColor?: string): CSSVars | undefined {
  if (!color && !textColor) return undefined
  const [bg, on] = color ? (ROLE[color] ?? [color, 'var(--on-primary)']) : [undefined, undefined]
  const solid = v === 'filled' || v === 'danger'
  if (v === 'tonal' && color) {
    const [fill, ink] = TONAL[color] ?? [`color-mix(in srgb, ${color} 22%, var(--s2))`, color]
    return { background: fill, color: textColor ?? ink }
  }
  return {
    ...(solid && bg ? { background: bg } : null),
    color: textColor ?? (solid ? on : bg),
  }
}

export interface ButtonProps extends StyleProps, NativeButton {
  children?: ReactNode
  /** filled — main action · tonal — secondary · outlined / text — low emphasis · danger — destructive. */
  variant?: BtnVariant
  /** Preset: default h48 · medium h40 · small h32. Fine-tune with `height` or the `--lz-button-*` tokens. */
  size?: BtnSize
  /** Leading icon name. */
  icon?: string
  /** Trailing icon name. */
  iconEnd?: string
  /** Icon box size (px or CSS length). Default follows `size`. */
  iconSize?: Size
  /** Swap the icon for a morphing spinner and stop taking clicks. */
  loading?: boolean
  /** Stretch to the container's width. Same as `width="100%"`. */
  block?: boolean
  /** Alias of `block`. */
  fullWidth?: boolean
  /** Colour role (`primary` `tertiary` `ok` `warn` `crit`) or any CSS colour. */
  color?: ButtonColor
  /** Text/icon colour override. */
  textColor?: string
  /** Corner radius override (px or CSS). */
  radius?: Size
  /** Font size override (px or CSS). */
  fontSize?: Size
  type?: 'button' | 'submit' | 'reset'
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  ref?: Ref<HTMLButtonElement>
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
  fullWidth,
  color,
  textColor,
  radius,
  fontSize,
  onClick,
  type = 'button',
  ...props
}: ButtonProps) {
  const glyph = iconSize ?? sc(SIZE[size].icon)
  const { className, style, rest } = rootProps('lz-Button', props, {
    ...paint(variant, color, textColor),
    ...(radius !== undefined ? { borderRadius: toCss(radius) } : null),
    ...(fontSize !== undefined ? { fontSize: toCss(fontSize) } : null),
  })
  return (
    <Base
      $v={variant}
      $s={size}
      $block={block || fullWidth}
      type={type}
      aria-busy={loading || undefined}
      onClick={loading ? undefined : onClick}
      {...rest}
      className={className}
      style={style}
    >
      {loading ? (
        <Spinner className="lz-Button-spinner">
          <span />
        </Spinner>
      ) : icon ? (
        <Icon className="lz-Button-icon" name={icon} size={glyph} color="currentColor" />
      ) : null}
      {children}
      {iconEnd && !loading && <Icon className="lz-Button-iconEnd" name={iconEnd} size={glyph} color="currentColor" />}
    </Base>
  )
}

// ── Icon button: 48 square, r24 rest → r16 pressed; `selected` fills --pc, `tonal` sits on --s2. ──
const IconBase = styled.button<{ $sel?: boolean; $tonal?: boolean; $size: number }>`
  width: ${(p) => tok('icon-button-size', p.$size)};
  height: ${(p) => tok('icon-button-size', p.$size)};
  flex: none;
  border: none;
  display: grid;
  place-items: center;
  cursor: pointer;
  border-radius: ${(p) => (p.$sel ? rtok('icon-button-radius-selected', Math.round(p.$size / 3)) : rtok('icon-button-radius', Math.round(p.$size / 2)))};
  background: ${(p) => (p.$sel ? 'var(--pc)' : p.$tonal ? 'var(--s2)' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on-var)')};
  transition:
    border-radius 0.36s var(--sp-fast),
    transform 0.36s var(--sp-fast),
    background-color 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--pc)' : 'var(--s2)')};
    color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on)')};
  }
  &:active {
    transform: scale(0.92);
    border-radius: ${(p) => rtok('icon-button-radius-pressed', Math.round(p.$size * 0.29))};
    background: var(--s3);
  }
  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--s1), 0 0 0 4px var(--primary);
  }
  &:disabled {
    cursor: default;
    opacity: 0.4;
  }
`
export interface IconButtonProps extends StyleProps, NativeButton {
  /** Icon name. */
  icon: string
  /** Square size (px). Default 48. */
  size?: number
  /** Glyph size (px or CSS). Default 18. */
  glyph?: Size
  /** Toggled on: fills with `--pc` and squares off. */
  selected?: boolean
  /** Sit on `--s2` at rest. */
  tonal?: boolean
  /** Glyph colour override. */
  color?: string
  /** Accessible name — also the hover tooltip. Strongly recommended: an icon alone has no text. */
  title?: string
  type?: 'button' | 'submit' | 'reset'
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  ref?: Ref<HTMLButtonElement>
}

export function IconButton({
  icon,
  size = 48,
  glyph = 18,
  selected,
  tonal,
  color,
  title,
  type = 'button',
  ...props
}: IconButtonProps) {
  const { className, style, rest } = rootProps('lz-IconButton', props, color ? { color } : undefined)
  return (
    <IconBase
      $sel={selected}
      $tonal={tonal}
      $size={size}
      type={type}
      title={title}
      aria-label={props['aria-label'] ?? title}
      aria-pressed={selected === undefined ? undefined : selected}
      {...rest}
      className={className}
      style={style}
    >
      <Icon name={icon} size={glyph} color="currentColor" />
    </IconBase>
  )
}

// ── FAB: 56·r18 on --tc, rounds to r28 and squishes on press. ──
const FabBase = styled.button`
  width: ${tok('fab-size', 56)};
  height: ${tok('fab-size', 56)};
  flex: none;
  border: none;
  border-radius: ${rtok('fab-radius', 18)};
  background: var(--tc);
  color: var(--on-tc);
  display: grid;
  place-items: center;
  cursor: pointer;
  font-family: var(--font-ui);
  font-size: ${ftok('fab-font-size', 15)};
  box-shadow: var(--lz-fab-shadow, 0 10px 26px rgba(0, 0, 0, 0.26));
  transition:
    border-radius 0.36s var(--sp-fast),
    transform 0.36s var(--sp-fast);
  &:active {
    transform: scale(0.94);
    border-radius: ${rtok('fab-radius-pressed', 28)};
  }
  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--s1), 0 0 0 4px var(--primary);
  }
`
export interface FabProps extends StyleProps, NativeButton {
  /** Icon name. Default `add`. */
  icon?: string
  /** Optional text: turns the FAB into an extended FAB. */
  label?: ReactNode
  /** Glyph size (px or CSS). Default 24. */
  glyph?: Size
  /** Accessible name / tooltip. */
  title?: string
  type?: 'button' | 'submit' | 'reset'
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  ref?: Ref<HTMLButtonElement>
}

export function Fab({ icon = 'add', label, glyph = 24, title, type = 'button', ...props }: FabProps) {
  const { className, style, rest } = rootProps(
    'lz-Fab',
    props,
    label ? { width: 'auto', padding: `0 ${sc(20)}`, gap: sc(10), display: 'flex', fontWeight: 700 } : undefined,
  )
  return (
    <FabBase
      type={type}
      title={title}
      aria-label={props['aria-label'] ?? title}
      {...rest}
      className={className}
      style={style}
    >
      <Icon name={icon} size={glyph} color="currentColor" />
      {label}
    </FabBase>
  )
}
