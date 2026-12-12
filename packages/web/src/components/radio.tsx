// v2 Radio (canon: Ref - Components §12): a 22 ring whose dot springs 0 → 1 on select. RadioGroup lays out a labelled
// list, a row, or cards. Tokens: --lz-radio-size 22 · --lz-card-radius 16 · the field family.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok, useControlled } from '../system'

// ── Radio: 22 ring, dot springs 0→1 on select. RadioGroup lays out a labelled list or cards. ──
const RadioRow = styled.button<{ $card: boolean; $sel: boolean }>`
  border: none;
  background: ${(p) => (p.$card ? 'var(--lz-field-bg, var(--s2))' : 'transparent')};
  color: inherit;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: ${(p) => sc(p.$card ? 12 : 10)};
  text-align: left;
  width: ${(p) => (p.$card ? '100%' : 'auto')};
  box-sizing: border-box;
  ${(p) =>
    p.$card
      ? `min-height:${sc(56)};border-radius:${rtok('card-radius', 16)};padding:${sc(8)} ${sc(14)} ${sc(8)} ${sc(12)};box-shadow:${
          p.$sel ? 'inset 0 0 0 2px var(--primary)' : 'none'
        };`
      : `padding:${sc(4)} 0;`}
  font-family: var(--font-ui);
  transition: box-shadow 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$card ? 'var(--s3)' : 'transparent')};
  }
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`
const RadioRing = styled.span<{ $sel: boolean }>`
  width: ${tok('radio-size', 22)};
  height: ${tok('radio-size', 22)};
  flex: none;
  border-radius: 50%;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 2px ${(p) => (p.$sel ? 'var(--primary)' : 'var(--on-var)')};
  & > span {
    width: 45%;
    height: 45%;
    border-radius: 50%;
    background: var(--primary);
    transform: scale(${(p) => (p.$sel ? 1 : 0)});
    transition: transform 0.23s var(--sp-fast);
  }
`
const RadioLabel = styled.span`
  font-family: var(--font-ui);
  font-size: ${ftok('field-font-size', 14)};
  color: var(--on);
`
const CardMeta = styled.div`
  flex: 1;
  min-width: 0;
`
const CardName = styled.div`
  font-size: ${ftok('field-font-size', 14)};
  font-weight: 700;
  color: var(--on);
`
const CardSub = styled.div`
  font-size: ${ftok('helper-font-size', 12)};
  color: var(--on-var);
`
const List = styled.div<{ $row?: boolean; $cards?: boolean }>`
  display: flex;
  flex-direction: ${(p) => (p.$row ? 'row' : 'column')};
  flex-wrap: wrap;
  gap: ${(p) => sc(p.$cards ? 8 : p.$row ? 16 : 4)};
`
export interface RadioItem {
  value: string
  label: ReactNode
  sub?: ReactNode
  disabled?: boolean
}
export interface RadioGroupProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  items: RadioItem[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled group. */
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
  /** Each option as an --s2 card with a second line. */
  cards?: boolean
  /** Lay options out in a row (wrapping) instead of a column. */
  row?: boolean
  ref?: Ref<HTMLDivElement>
}
export function RadioGroup({
  items,
  value: valueProp,
  defaultValue = '',
  onChange,
  cards,
  row,
  ...props
}: RadioGroupProps) {
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const { className, style, rest } = rootProps('lz-RadioGroup', props)
  return (
    <List role="radiogroup" $row={row} $cards={cards} {...rest} className={className} style={style}>
      {items.map((o) => {
        const sel = o.value === value
        return (
          <RadioRow
            key={o.value}
            type="button"
            role="radio"
            aria-checked={sel}
            className="lz-RadioGroup-option"
            $card={!!cards}
            $sel={sel}
            disabled={o.disabled}
            onClick={() => setValue(o.value)}
          >
            <RadioRing $sel={sel}>
              <span />
            </RadioRing>
            {cards ? (
              <CardMeta>
                <CardName>{o.label}</CardName>
                {o.sub && <CardSub>{o.sub}</CardSub>}
              </CardMeta>
            ) : (
              <RadioLabel>{o.label}</RadioLabel>
            )}
          </RadioRow>
        )
      })}
    </List>
  )
}
