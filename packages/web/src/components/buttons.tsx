'use client'
// v2 buttons (canon: Ref - Components §01). Filled for the main action, tonal secondary, outlined/text
// low-emphasis, danger destructive. h48·r24·Onest700/15 default; medium h40·r20 dense; small h32·r16.
// Press squishes on a spring — corners square off, scale .94. Loading swaps a morphing glyph for the icon.
// Parts: .lz-button[data-variant][data-size][data-block][aria-busy] · __icon · __icon-end · __spinner ·
// __spinner-shape; .lz-icon-button[data-selected][data-tonal] · __icon; .lz-fab[data-extended] · __icon.
// Tokens: --lz-button-height · --lz-button-padding-x · --lz-button-radius · --lz-button-radius-pressed ·
// --lz-button-font-size · --lz-button-font-family · --lz-button-font-weight · --lz-button-bg · --lz-button-fg ·
// --lz-button-icon-size; --lz-icon-button-size 48 · --lz-icon-button-glyph 18 · --lz-icon-button-fg ·
// --lz-icon-button-radius · --lz-icon-button-radius-selected · --lz-icon-button-radius-pressed; --lz-fab-size 56 ·
// --lz-fab-radius 18 · --lz-fab-radius-pressed 28 · --lz-fab-font-size 15 · --lz-fab-shadow · --lz-fab-glyph 24.
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, sc, toCss } from '../system'
import './buttons.css'

type NativeButton = NativeProps<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'>

export type BtnVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'danger'
export type BtnSize = 'default' | 'medium' | 'small'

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
/** `color` / `textColor` → the variant's paint tokens (filled: background + ink; others: ink). */
function paint(v: BtnVariant, color?: string, textColor?: string): CSSVars | undefined {
  if (!color && !textColor) return undefined
  const [bg, on] = color ? (ROLE[color] ?? [color, 'var(--on-primary)']) : [undefined, undefined]
  const solid = v === 'filled' || v === 'danger'
  if (v === 'tonal' && color) {
    const [fill, ink] = TONAL[color] ?? [`color-mix(in srgb, ${color} 22%, var(--s2))`, color]
    return { '--lz-button-bg': fill, '--lz-button-fg': textColor ?? ink }
  }
  return {
    '--lz-button-bg': solid ? bg : undefined,
    '--lz-button-fg': textColor ?? (solid ? on : bg),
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
  const vars: CSSVars = {
    ...paint(variant, color, textColor),
    '--lz-button-radius': toCss(radius),
    '--lz-button-font-size': toCss(fontSize),
    '--lz-button-icon-size': toCss(iconSize),
  }
  const { className, style, rest } = rootProps('lz-button', props, vars)
  return (
    <button
      data-variant={variant}
      data-size={size}
      data-block={block || fullWidth || undefined}
      type={type}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      // A busy button stays focusable (no `disabled`, so focus isn't lost) but must not act: cancelling the click
      // also stops a form submit, from a press and from Enter in a field (implicit submission clicks it too).
      onClick={loading ? (e) => e.preventDefault() : onClick}
      {...rest}
      className={className}
      style={style}
    >
      {loading ? (
        <span className="lz-button__spinner">
          <span className="lz-button__spinner-shape" />
        </span>
      ) : icon ? (
        <Icon className="lz-button__icon" name={icon} />
      ) : null}
      {children}
      {iconEnd && !loading && <Icon className="lz-button__icon lz-button__icon-end" name={iconEnd} />}
    </button>
  )
}

// ── Icon button: 48 square, r24 rest → r16 pressed; `selected` fills --pc, `tonal` sits on --s2. ──
export interface IconButtonProps extends StyleProps, NativeButton {
  /** Icon name. */
  icon: string
  /** Square size (px). Default 48, or the `--lz-icon-button-size` token. */
  size?: number
  /** Glyph size (px or CSS). Default 18 (scaled), or the `--lz-icon-button-glyph` token. */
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
  size,
  glyph,
  selected,
  tonal,
  color,
  title,
  type = 'button',
  ...props
}: IconButtonProps) {
  const vars: CSSVars = {
    '--lz-icon-button-size': size === undefined ? undefined : sc(size),
    '--lz-icon-button-glyph': toCss(glyph),
    '--lz-icon-button-fg': color,
  }
  const { className, style, rest } = rootProps('lz-icon-button', props, vars)
  return (
    <button
      data-selected={selected || undefined}
      data-tonal={tonal || undefined}
      type={type}
      title={title}
      aria-label={props['aria-label'] ?? title}
      aria-pressed={selected === undefined ? undefined : selected}
      {...rest}
      className={className}
      style={style}
    >
      <Icon className="lz-icon-button__icon" name={icon} />
    </button>
  )
}

// ── FAB: 56·r18 on --tc, rounds to r28 and squishes on press. ──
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

export function Fab({ icon = 'add', label, glyph, title, type = 'button', ...props }: FabProps) {
  const vars: CSSVars | undefined = glyph === undefined ? undefined : { '--lz-fab-glyph': toCss(glyph) }
  const { className, style, rest } = rootProps('lz-fab', props, vars)
  return (
    <button
      data-extended={label ? '' : undefined}
      type={type}
      title={title}
      aria-label={props['aria-label'] ?? title}
      {...rest}
      className={className}
      style={style}
    >
      <Icon className="lz-fab__icon" name={icon} />
      {label}
    </button>
  )
}
