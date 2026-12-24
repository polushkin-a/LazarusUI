/// <reference path="./css.d.ts" />
// The customization system every DOM component shares.
//
// Four layers, from global to local — each one overrides the one above it:
//   1. Theme      — colours as CSS vars (`--vsl-primary`, `--vsl-s2`, …) from `useThemeVars` / `<ThemeScope>` / `createTheme`.
//   2. Global knobs — `--vsl-scale` (all sizes), `--vsl-font-scale` (all text), `--vsl-radius-scale` (all corners),
//                   `--vsl-font-ui` / `--vsl-font-mono` (families). Set them on any element: they cascade to its subtree.
//   3. Component tokens — `--vsl-button-height`, `--vsl-field-radius`, … one per dimension that matters.
//   4. Props — `className`, `style`, layout props (`width`, `flex`, `margin`, …), `ref` and every native attribute.
//
// Numbers are pixels; strings pass through untouched, so any CSS unit works: `'100%'`, `'auto'`, `'12rem'`, `'50vw'`,
// `'fit-content'`, `'calc(100% - 2rem)'`.
import { type CSSProperties, type Ref, type RefCallback, useCallback, useMemo, useState } from 'react'
import './styles/motion.css'
import './styles/base.css'

/** A CSS length: a number is pixels, a string is any CSS value (`'auto'`, `'100%'`, `'2rem'`, `'min(40ch, 100%)'`). */
export type Size = number | string

/** Number → `px`, string → as-is, nullish → undefined. */
export const toCss = (v: Size | undefined | null): string | undefined =>
  v == null ? undefined : typeof v === 'number' ? `${v}px` : v

/** A pixel value that follows the global `--vsl-scale` knob. */
export const sc = (px: number) => `calc(${px}px * var(--vsl-scale, 1))`

/** A font size that follows `--vsl-scale` × `--vsl-font-scale` (no per-component token). */
export const fs = (px: number) => `calc(${px}px * var(--vsl-scale, 1) * var(--vsl-font-scale, 1))`

/** Layout props every component accepts — sizing, flex-item behaviour and outer spacing. */
export interface LayoutProps {
  width?: Size
  height?: Size
  minWidth?: Size
  maxWidth?: Size
  minHeight?: Size
  maxHeight?: Size
  /** CSS `flex` shorthand: `1`, `'1 1 0'`, `'none'`, … */
  flex?: CSSProperties['flex']
  /** `flex-grow`; `true` = 1. */
  grow?: boolean | number
  /** `flex-shrink`; `false` = 0. */
  shrink?: boolean | number
  /** `flex-basis`. */
  basis?: Size
  alignSelf?: CSSProperties['alignSelf']
  justifySelf?: CSSProperties['justifySelf']
  order?: number
  /** Outer spacing: a number (px) or any CSS `margin` value (`'0 auto'`, `'1rem 0'`). */
  margin?: Size
}

/** What every VesselUI DOM component accepts on its root element, on top of its own props. */
export interface StyleProps extends LayoutProps {
  className?: string
  style?: CSSProperties
}

const LAYOUT_KEYS = [
  'width',
  'height',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'flex',
  'grow',
  'shrink',
  'basis',
  'alignSelf',
  'justifySelf',
  'order',
  'margin',
] as const satisfies readonly (keyof LayoutProps)[]

const flexNum = (v: boolean | number | undefined, t: number, f: number) =>
  v === undefined ? undefined : v === true ? t : v === false ? f : v

/** Layout props → inline style. */
export function layoutStyle(p: LayoutProps): CSSProperties {
  const s: CSSProperties = {
    width: toCss(p.width),
    height: toCss(p.height),
    minWidth: toCss(p.minWidth),
    maxWidth: toCss(p.maxWidth),
    minHeight: toCss(p.minHeight),
    maxHeight: toCss(p.maxHeight),
    flex: p.flex,
    flexGrow: flexNum(p.grow, 1, 0),
    flexShrink: flexNum(p.shrink, 1, 0),
    flexBasis: toCss(p.basis),
    alignSelf: p.alignSelf,
    justifySelf: p.justifySelf,
    order: p.order,
    margin: toCss(p.margin),
  }
  for (const k of Object.keys(s) as (keyof CSSProperties)[]) if (s[k] === undefined) delete s[k]
  return s
}

/** Join class names, skipping falsy ones. */
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/**
 * Split a component's props into what goes on its root element (`className` with the stable `vsl-<Name>` class, a
 * `style` that merges layout props under the caller's own `style`) and everything else (native attributes, `ref`,
 * the component's own props).
 */
export function rootProps<P extends StyleProps>(
  name: string,
  props: P,
  base?: CSSProperties,
): { className: string; style: CSSProperties | undefined; rest: Omit<P, keyof StyleProps> } {
  const { className, style, ...others } = props
  const layout: LayoutProps = {}
  const rest: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(others)) {
    if ((LAYOUT_KEYS as readonly string[]).includes(k)) (layout as Record<string, unknown>)[k] = v
    // One that is `undefined` leaves the component its default.
    else if (v !== undefined) rest[k] = v
  }
  const merged: Record<string, unknown> = { ...base, ...layoutStyle(layout), ...style }
  for (const k of Object.keys(merged)) if (merged[k] === undefined) delete merged[k]
  return {
    className: cx(name, className),
    style: Object.keys(merged).length ? (merged as CSSProperties) : undefined,
    rest: rest as Omit<P, keyof StyleProps>,
  }
}

/** Custom properties in a `style` object (`{ '--vsl-button-height': '56px' }`) without a cast at every call site. */
export type CSSVars = CSSProperties & Record<`--${string}`, string | number | undefined>

/** A native element's attributes minus the ones VesselUI owns (`style`, layout props, `color`, …) and any `Extra`. */
export type NativeProps<A, Extra extends PropertyKey = never> = Omit<A, keyof StyleProps | 'color' | 'title' | Extra>

/**
 * Controlled-or-uncontrolled state: pass `value` to control it, or only `defaultValue` (or nothing) and the component
 * keeps its own. `onChange` fires either way. The third item puts the component's own state back to `defaultValue`, as a
 * form reset does: without `onChange`, and a controlled value stays with its owner.
 */
export function useControlled<T>(
  value: T | undefined,
  defaultValue: T,
  onChange?: (v: T) => void,
): [T, (v: T) => void, () => void] {
  const [own, setOwn] = useState(defaultValue)
  const controlled = value !== undefined
  const set = useCallback(
    (v: T) => {
      if (!controlled) setOwn(v)
      onChange?.(v)
    },
    [controlled, onChange],
  )
  return [controlled ? value : own, set, () => setOwn(defaultValue)]
}

/** Whether a layer is open: `useControlled` that speaks up only when it changes. */
export function useOpen(open: boolean | undefined, defaultOpen = false, onOpenChange?: (open: boolean) => void) {
  const [on, set] = useControlled(open, defaultOpen, onOpenChange)
  return [on, (v: boolean) => (v === on ? undefined : set(v))] as const
}

/**
 * One ref callback that feeds several refs — a component's own `useRef` and the caller's `ref` prop — so neither
 * overrides the other. A callback ref that returns a cleanup (React 19) gets that cleanup on detach, not a `null`
 * call; every other ref is reset with `null` as usual.
 */
export function useMergedRef<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return useMemo(
    () => (el: T | null) => {
      const undo = refs.map((r) => {
        if (typeof r === 'function') {
          const cleanup = r(el)
          return typeof cleanup === 'function' ? cleanup : () => r(null)
        }
        if (r) (r as { current: T | null }).current = el
        return () => {
          if (r) (r as { current: T | null }).current = null
        }
      })
      return () => {
        for (const u of undo) u()
      }
    },
    refs,
  )
}
