// v2 buttons (canon: Ref - Components §01). Filled for the main action, tonal secondary, outlined/text
// low-emphasis, danger destructive. h48·r24·Onest700/15 default; medium h40·r20 dense; small h32·r16.
// Press squishes on a spring — corners square off, scale .94. Loading swaps a morphing glyph for the icon.
import styled, { css } from 'styled-components'
import { Icon } from '../Icon'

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
  height: ${(p) => SIZE[p.$s].h}px;
  padding: 0 ${(p) => SIZE[p.$s].pad}px;
  border-radius: ${(p) => SIZE[p.$s].r}px;
  font-size: ${(p) => SIZE[p.$s].fs}px;
  width: ${(p) => (p.$block ? '100%' : 'auto')};
  box-sizing: border-box;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: var(--font-ui);
  font-weight: 700;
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
    border-radius: ${(p) => SIZE[p.$s].pr}px;
  }
  &:focus-visible {
    outline: none;
    box-shadow:
      ${(p) => (p.$v === 'outlined' ? 'inset 0 0 0 1.5px var(--outline),' : '')} 0 0 0 2px var(--s1),
      0 0 0 4px var(--primary);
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
  width: 18px;
  height: 18px;
  display: inline-grid;
  place-items: center;
  flex: none;
  & > span {
    width: 13px;
    height: 13px;
    background: currentColor;
    animation: lzMorphBtn 1.6s var(--sp-def) infinite;
  }
`

export function Button({
  children,
  variant = 'filled',
  size = 'default',
  icon,
  loading,
  block,
  disabled,
  onClick,
  type = 'button',
}: {
  children: React.ReactNode
  variant?: BtnVariant
  size?: BtnSize
  icon?: string
  loading?: boolean
  block?: boolean
  disabled?: boolean
  onClick?: () => void
  type?: 'button' | 'submit'
}) {
  return (
    <Base
      $v={variant}
      $s={size}
      $block={block}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      onClick={loading ? undefined : onClick}
    >
      {loading ? (
        <Spinner>
          <span />
        </Spinner>
      ) : icon ? (
        <Icon name={icon} size={SIZE[size].icon} color="currentColor" />
      ) : null}
      {children}
    </Base>
  )
}

// ── Icon button: 48 square, r24 rest → r16 pressed; `selected` fills --pc, `tonal` sits on --s2. ──
const IconBase = styled.button<{ $sel?: boolean; $tonal?: boolean; $size: number }>`
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  flex: none;
  border: none;
  display: grid;
  place-items: center;
  cursor: pointer;
  border-radius: ${(p) => (p.$sel ? Math.round(p.$size / 3) : Math.round(p.$size / 2))}px;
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
    border-radius: ${(p) => Math.round(p.$size * 0.29)}px;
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
export function IconButton({
  icon,
  size = 48,
  glyph = 18,
  selected,
  tonal,
  disabled,
  title,
  onClick,
}: {
  icon: string
  size?: number
  glyph?: number
  selected?: boolean
  tonal?: boolean
  disabled?: boolean
  title?: string
  onClick?: () => void
}) {
  return (
    <IconBase $sel={selected} $tonal={tonal} $size={size} disabled={disabled} title={title} onClick={onClick}>
      <Icon name={icon} size={glyph} color="currentColor" />
    </IconBase>
  )
}

// ── FAB: 56·r18 on --tc, rounds to r28 and squishes on press. ──
const FabBase = styled.button`
  width: 56px;
  height: 56px;
  flex: none;
  border: none;
  border-radius: 18px;
  background: var(--tc);
  color: var(--on-tc);
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.26);
  transition:
    border-radius 0.36s var(--sp-fast),
    transform 0.36s var(--sp-fast);
  &:active {
    transform: scale(0.94);
    border-radius: 28px;
  }
  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--s1), 0 0 0 4px var(--primary);
  }
`
export function Fab({ icon = 'add', title, onClick }: { icon?: string; title?: string; onClick?: () => void }) {
  return (
    <FabBase title={title} onClick={onClick}>
      <Icon name={icon} size={24} color="currentColor" />
    </FabBase>
  )
}
