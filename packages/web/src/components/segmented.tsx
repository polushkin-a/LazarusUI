// v2 Segmented (canon: Ref - Components §02): a --s2 track; the selected option lifts to --s1. Single choice, a
// radiogroup to assistive tech; ←/→ move the choice. `fullWidth` stretches the options to fill the row.
// Tokens: --lz-segmented-bg (--s2) · --lz-segmented-selected (--s1) · --lz-segmented-font-size 13.5.
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, sc, type StyleProps, useControlled } from '../system'

export interface SegOption {
  value: string
  label?: ReactNode
  icon?: string
  disabled?: boolean
  /** Accessible name for an icon-only option. */
  title?: string
}

const SegTrack = styled.div<{ $h: number; $off?: boolean; $full?: boolean }>`
  height: ${(p) => sc(p.$h)};
  box-sizing: border-box;
  padding: ${sc(3)};
  border-radius: calc(${(p) => sc(p.$h)} / 2 * var(--lz-radius-scale, 1));
  background: var(--lz-segmented-bg, var(--s2));
  display: ${(p) => (p.$full ? 'flex' : 'inline-flex')};
  gap: ${sc(2)};
  opacity: ${(p) => (p.$off ? 0.4 : 1)};
  pointer-events: ${(p) => (p.$off ? 'none' : 'auto')};
`
const SegItem = styled.button<{ $sel: boolean; $icon: boolean; $r: number; $full?: boolean }>`
  height: 100%;
  box-sizing: border-box;
  flex: ${(p) => (p.$full ? '1 1 0' : 'none')};
  padding: ${(p) => (p.$icon ? '0' : `0 ${sc(14)}`)};
  min-width: ${(p) => (p.$icon ? sc(30) : 'auto')};
  border: none;
  border-radius: calc(${(p) => sc(p.$r)} * var(--lz-radius-scale, 1));
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${sc(6)};
  font-family: var(--font-ui);
  font-size: ${ftok('segmented-font-size', 13.5)};
  font-weight: ${(p) => (p.$sel ? 700 : 600)};
  white-space: nowrap;
  cursor: pointer;
  background: ${(p) => (p.$sel ? 'var(--lz-segmented-selected, var(--s1))' : 'transparent')};
  color: ${(p) => (p.$sel ? 'var(--on)' : 'var(--on-var)')};
  box-shadow: ${(p) => (p.$sel ? '0 1px 3px rgba(0,0,0,.18)' : 'none')};
  transition: background-color 0.23s var(--fx);
  &:hover {
    background: ${(p) => (p.$sel ? 'var(--lz-segmented-selected, var(--s1))' : 'var(--s3)')};
  }
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: -2px;
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`

export interface SegmentedProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: SegOption[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled control. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Track height in px (default 40). */
  size?: number
  disabled?: boolean
  /** Stretch: options share the row equally. */
  fullWidth?: boolean
  ref?: Ref<HTMLDivElement>
}

export function Segmented({
  options,
  value: valueProp,
  defaultValue,
  onChange,
  size = 40,
  disabled,
  fullWidth,
  ...props
}: SegmentedProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue ?? options[0]?.value ?? '', onChange)
  const live = options.filter((o) => !o.disabled)
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d || !live.length) return
    e.preventDefault()
    const at = live.findIndex((o) => o.value === value)
    setValue(live[(at + d + live.length) % live.length].value)
  }
  const { className, style, rest } = rootProps('lz-Segmented', props)
  return (
    <SegTrack
      role="radiogroup"
      $h={size}
      $off={disabled}
      $full={fullWidth}
      onKeyDown={onKey}
      {...rest}
      className={className}
      style={style}
    >
      {options.map((o) => {
        const sel = o.value === value
        return (
          <SegItem
            key={o.value}
            type="button"
            role="radio"
            aria-checked={sel}
            aria-label={o.title}
            title={o.title}
            tabIndex={sel ? 0 : -1}
            className="lz-Segmented-option"
            $sel={sel}
            $icon={!o.label}
            $r={(size - 6) / 2}
            $full={fullWidth}
            disabled={o.disabled}
            onClick={() => setValue(o.value)}
          >
            {o.icon && <Icon name={o.icon} size={sc(18)} color="currentColor" />}
            {o.label}
          </SegItem>
        )
      })}
    </SegTrack>
  )
}
