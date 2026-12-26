'use client'
// buttons. Filled for the main action, tonal secondary, outlined/text
// low-emphasis, danger destructive. h48·r24·Onest700/15 default; medium h40·r20 dense; small h32·r16.
// Press squishes on a spring — corners square off, scale .94. Loading swaps a morphing glyph for the icon.
// Parts: .vsl-button[data-variant][data-size][data-block][aria-busy] · __icon · __icon-end · __spinner ·
// __spinner-shape; .vsl-icon-button[data-selected][data-tonal] · __icon; .vsl-fab[data-extended] · __icon.
// Tokens: --vsl-button-height · --vsl-button-padding-x · --vsl-button-radius · --vsl-button-radius-pressed ·
// --vsl-button-font-size · --vsl-button-font-family · --vsl-button-font-weight · --vsl-button-bg · --vsl-button-fg ·
// --vsl-button-icon-size; --vsl-icon-button-size 48 · --vsl-icon-button-glyph 18 · --vsl-icon-button-fg ·
// --vsl-icon-button-radius · --vsl-icon-button-radius-selected · --vsl-icon-button-radius-pressed; --vsl-fab-size 56 ·
// --vsl-fab-radius 18 · --vsl-fab-radius-pressed 28 · --vsl-fab-font-size 15 · --vsl-fab-shadow (none) ·
// --vsl-fab-glyph 26.
import { Slot } from '../render'
import type { ButtonHTMLAttributes, MouseEvent, ReactElement, ReactNode, Ref } from 'react'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, sc, toCss } from '../system'
import './buttons.css'

type NativeButton = NativeProps<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'>

export type BtnVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'danger'
export type BtnSize = 'default' | 'medium' | 'small'

/** A theme colour role for `color`, or any CSS colour. */
export type ButtonColor = 'primary' | 'tertiary' | 'ok' | 'warn' | 'crit' | (string & {})
const ROLE: Record<string, [string, string]> = {
  primary: ['var(--vsl-primary)', 'var(--vsl-on-primary)'],
  tertiary: ['var(--vsl-tertiary)', 'var(--vsl-on-tertiary)'],
  ok: ['var(--vsl-ok)', 'var(--vsl-on-status)'],
  warn: ['var(--vsl-warn)', 'var(--vsl-on-status)'],
  crit: ['var(--vsl-crit)', 'var(--vsl-on-status)'],
}
// Tonal fill + ink per role: the theme's container pairs, which every palette keeps at AA contrast.
const TONAL: Record<string, [string, string]> = {
  primary: ['var(--vsl-pc)', 'var(--vsl-on-pc)'],
  tertiary: ['var(--vsl-tc)', 'var(--vsl-on-tc)'],
  ok: ['var(--vsl-ok-c)', 'var(--vsl-ok)'],
  warn: ['var(--vsl-warn-c)', 'var(--vsl-warn)'],
  crit: ['var(--vsl-crit-c)', 'var(--vsl-crit)'],
}
/** `color` / `textColor` → the variant's paint tokens (filled: background + ink; others: ink). */
function paint(v: BtnVariant, color?: string, textColor?: string): CSSVars | undefined {
  if (!color && !textColor) return undefined
  const [bg, on] = color ? (ROLE[color] ?? [color, 'var(--vsl-on-primary)']) : [undefined, undefined]
  const solid = v === 'filled' || v === 'danger'
  if (v === 'tonal' && color) {
    const [fill, ink] = TONAL[color] ?? [`color-mix(in srgb, ${color} 22%, var(--vsl-s2))`, color]
    return { '--vsl-button-bg': fill, '--vsl-button-fg': textColor ?? ink }
  }
  return {
    '--vsl-button-bg': solid ? bg : undefined,
    '--vsl-button-fg': textColor ?? (solid ? on : bg),
  }
}

export interface ButtonProps extends StyleProps, NativeButton {
  children?: ReactNode
  /** filled — main action · tonal — secondary · outlined / text — low emphasis · danger — destructive. */
  variant?: BtnVariant
  /** Preset: default h48 · medium h40 · small h32. Fine-tune with `height` or the `--vsl-button-*` tokens. */
  size?: BtnSize
  /** Leading icon: a name, a path or an element. */
  icon?: IconSource
  /** Trailing icon; gone while `loading`. */
  iconEnd?: IconSource
  /** Icon box size (px or CSS length). Default follows `size`. */
  iconSize?: Size
  /** Swap the icons for a morphing spinner and stop taking clicks. */
  loading?: boolean
  /** Stretch to the container's width. Same as `width="100%"`. */
  block?: boolean
  /** Colour role (`primary` `tertiary` `ok` `warn` `crit`) or any CSS colour. */
  color?: ButtonColor
  /** Text/icon colour override. */
  textColor?: string
  /** Corner radius override (px or CSS). */
  radius?: Size
  /** Font size override (px or CSS). */
  fontSize?: Size
  /** Your own element in place of the `<button>`: a router's `<Link to="/x" />`. It gets the button's look, content
   * and props. */
  render?: ReactElement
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
  color,
  textColor,
  radius,
  fontSize,
  onClick,
  type = 'button',
  render,
  ...props
}: ButtonProps) {
  const vars: CSSVars = {
    ...paint(variant, color, textColor),
    '--vsl-button-radius': toCss(radius),
    '--vsl-button-font-size': toCss(fontSize),
    '--vsl-button-icon-size': toCss(iconSize),
  }
  const { className, style, rest } = rootProps('vsl-button', props, vars)
  return (
    <Slot
      as="button"
      render={render}
      data-variant={variant}
      data-size={size}
      data-block={block || undefined}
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
        <span className="vsl-button__spinner">
          <span className="vsl-button__spinner-shape" />
        </span>
      ) : icon ? (
        <Icon className="vsl-button__icon" name={icon} />
      ) : null}
      {children}
      {iconEnd && !loading && <Icon className="vsl-button__icon vsl-button__icon-end" name={iconEnd} />}
    </Slot>
  )
}

// ── Icon button: 48 square, r24 rest → r16 pressed; `selected` fills --vsl-pc, `tonal` sits on --vsl-s2. ──
export interface IconButtonProps extends StyleProps, NativeButton {
  icon: IconSource
  /** Square size (px). Default 48, or the `--vsl-icon-button-size` token. */
  size?: number
  /** Glyph size (px or CSS). Default 18 (scaled), or the `--vsl-icon-button-glyph` token. */
  iconSize?: Size
  /** Toggled on: fills with `--vsl-pc` and squares off. */
  selected?: boolean
  /** Sit on `--vsl-s2` at rest. */
  tonal?: boolean
  /** Glyph colour override. */
  color?: string
  /** Accessible name — also the hover tooltip. Strongly recommended: an icon alone has no text. */
  title?: string
  /** Your own element in place of the `<button>`: a router's `<Link to="/x" />`. It gets the button's look, content
   * and props. */
  render?: ReactElement
  type?: 'button' | 'submit' | 'reset'
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  ref?: Ref<HTMLButtonElement>
}

export function IconButton({
  icon,
  size,
  iconSize,
  selected,
  tonal,
  color,
  title,
  type = 'button',
  render,
  ...props
}: IconButtonProps) {
  const vars: CSSVars = {
    '--vsl-icon-button-size': size === undefined ? undefined : sc(size),
    '--vsl-icon-button-glyph': toCss(iconSize),
    '--vsl-icon-button-fg': color,
  }
  const { className, style, rest } = rootProps('vsl-icon-button', props, vars)
  return (
    <Slot
      as="button"
      render={render}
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
      <Icon className="vsl-icon-button__icon" name={icon} filled={selected} />
    </Slot>
  )
}

// ── FAB: 56·r18 on --vsl-tc, rounds to r28 and squishes on press. ──
export interface FabProps extends StyleProps, NativeButton {
  /** Default `add`. */
  icon?: IconSource
  /** Optional text: turns the FAB into an extended FAB. */
  label?: ReactNode
  /** Glyph size (px or CSS). Default 26 (scaled), or the `--vsl-fab-glyph` token. */
  iconSize?: Size
  /** Accessible name / tooltip. */
  title?: string
  /** Your own element in place of the `<button>`: a router's `<Link to="/x" />`. It gets the button's look, content
   * and props. */
  render?: ReactElement
  type?: 'button' | 'submit' | 'reset'
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  ref?: Ref<HTMLButtonElement>
}

export function Fab({ icon = 'add', label, iconSize, title, type = 'button', render, ...props }: FabProps) {
  const vars: CSSVars | undefined = iconSize === undefined ? undefined : { '--vsl-fab-glyph': toCss(iconSize) }
  const { className, style, rest } = rootProps('vsl-fab', props, vars)
  return (
    <Slot
      as="button"
      render={render}
      data-extended={label ? '' : undefined}
      type={type}
      title={title}
      aria-label={props['aria-label'] ?? title}
      {...rest}
      className={className}
      style={style}
    >
      <Icon className="vsl-fab__icon" name={icon} />
      {label}
    </Slot>
  )
}
