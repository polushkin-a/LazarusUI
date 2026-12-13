// v2 MultiSelect (canon: Tile Settings isMulti): an --s2 card with a "Select all" header row + checkbox item rows.
// Keyboard: Tab between rows, Space / Enter flips.
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps } from '../system'
import { Check } from './check'

// ── MultiSelect (isMulti): an s2 card with a "Select all" header row + checkbox item rows. ──
const MultiCard = styled.div`
  border-radius: ${rtok('card-radius', 16)};
  background: var(--lz-field-bg, var(--s2));
  padding: ${sc(4)} 0;
  font-family: var(--font-ui);
`
const MultiRow = styled.div<{ $divider?: boolean }>`
  min-height: ${sc(52)};
  display: flex;
  align-items: center;
  gap: ${sc(12)};
  padding: 0 ${sc(14)};
  cursor: pointer;
  outline: none;
  &:focus-visible {
    box-shadow: inset 0 0 0 2px var(--primary);
  }
  ${(p) => (p.$divider ? `box-shadow: inset 0 -1px 0 var(--outline); min-height: ${sc(44)};` : '')}
  &:hover {
    background: ${(p) => (p.$divider ? 'transparent' : 'var(--s3)')};
  }
`
const MultiMeta = styled.div`
  flex: 1;
  min-width: 0;
`
const MultiName = styled.div`
  font-size: ${ftok('field-font-size', 14)};
  font-weight: 600;
  color: var(--on);
`
const MultiSub = styled.div`
  font-size: ${ftok('hint-font-size', 11.5)};
  color: var(--on-var);
`
const AllTitle = styled.span`
  font-size: ${ftok('field-font-size', 14)};
  font-weight: 700;
  color: var(--on);
`
const AllCount = styled.span`
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: ${ftok('helper-font-size', 12)};
  color: var(--on-var);
`
const InUse = styled.span`
  font-size: ${ftok('overline-font-size', 11)};
  font-weight: 700;
  color: var(--ok);
  background: var(--ok-c);
  padding: ${sc(2)} ${sc(8)};
  border-radius: ${rtok('chip-radius', 8)};
`
export interface MultiItem {
  value: string
  name: string
  sub?: string
  current?: boolean
  /** A glyph before the name (an output's headphones / speaker). */
  icon?: string
}
export interface MultiSelectProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onToggle' | 'onChange'> {
  items: MultiItem[]
  selected: string[]
  /** Flip one item. */
  onToggle: (v: string) => void
  /** The "Select all" row. Default: selects every item, or clears them all when all are on — via `onChange`. */
  onAll?: () => void
  /** Fires with the whole new selection (an alternative to `onToggle` / `onAll`). */
  onChange?: (selected: string[]) => void
  /** Right side of the header row (`3 of 5`). Default `n / total`. */
  countLabel?: ReactNode
  /** Texts (i18n). */
  labels?: { all?: string; inUse?: string }
  ref?: Ref<HTMLDivElement>
}
export function MultiSelect({
  items,
  selected,
  onToggle,
  onAll,
  onChange,
  countLabel,
  labels = {},
  ...props
}: MultiSelectProps) {
  const all = items.length > 0 && items.every((i) => selected.includes(i.value))
  const some = items.some((i) => selected.includes(i.value))
  const all_ = () => (onAll ? onAll() : onChange?.(all ? [] : items.map((i) => i.value)))
  const flip = (v: string) => {
    onToggle(v)
    onChange?.(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v])
  }
  const key = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    fn()
  }
  const { className, style, rest } = rootProps('lz-MultiSelect', props)
  return (
    <MultiCard role="group" {...rest} className={className} style={style}>
      <MultiRow
        $divider
        role="checkbox"
        aria-checked={all ? true : some ? 'mixed' : false}
        tabIndex={0}
        onClick={all_}
        onKeyDown={key(all_)}
      >
        <Check on={all} mixed={some && !all} aria-hidden />
        <AllTitle>{labels.all ?? 'Select all'}</AllTitle>
        <AllCount>
          {countLabel ?? `${items.filter((i) => selected.includes(i.value)).length} / ${items.length}`}
        </AllCount>
      </MultiRow>
      {items.map((i) => (
        <MultiRow
          key={i.value}
          role="checkbox"
          tabIndex={0}
          aria-checked={selected.includes(i.value)}
          onClick={() => flip(i.value)}
          onKeyDown={key(() => flip(i.value))}
        >
          <Check on={selected.includes(i.value)} aria-hidden />
          {i.icon && <Icon name={i.icon} size={sc(20)} color="var(--on-var)" />}
          <MultiMeta>
            <MultiName>{i.name}</MultiName>
            {i.sub && <MultiSub>{i.sub}</MultiSub>}
          </MultiMeta>
          {i.current && <InUse>{labels.inUse ?? 'In use'}</InUse>}
        </MultiRow>
      ))}
    </MultiCard>
  )
}
