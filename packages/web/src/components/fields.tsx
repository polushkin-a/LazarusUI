// v2 Tile Settings field primitives (canon: v2/Tile Settings.dc.html). One set of controls shared by the
// action inspector and the plugin-config inspector so every field reads identically to the design: a 44px
// s2 text pill, a sliding toggle, a custom select with an s3 options sheet, a multiselect card with a
// square→pill checkbox, a 6-col icon grid, a two-tone slider, and a tinted note row.
import styled from 'styled-components'
import { Icon } from '../Icon'

// ── Section label (12.5/700 on-var) + optional right-aligned kind tag (Geist 10.5 on-var). ──
const LabelRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`
const LabelText = styled.span`
  font-size: 12.5px;
  font-weight: 700;
  color: var(--on-var);
`
const KindTag = styled.span`
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--on-var);
`
export function FieldLabel({ label, kind }: { label: string; kind?: string }) {
  return (
    <LabelRow>
      <LabelText>{label}</LabelText>
      {kind && <KindTag>{kind}</KindTag>}
    </LabelRow>
  )
}

// ── Text (isText): 44px s2 pill, Onest 500 14px. ──
export const FieldText = styled.input`
  height: 44px;
  box-sizing: border-box;
  border-radius: 14px;
  background: var(--s2);
  border: none;
  outline: none;
  padding: 0 14px;
  color: var(--on);
  font-family: var(--font-ui);
  font-size: 14px;
  font-weight: 500;
  width: 100%;
  &:focus {
    box-shadow: inset 0 0 0 2px var(--primary);
  }
  &::placeholder {
    color: var(--on-var);
  }
`

// ── Toggle (isToggle): title/sub on the left, a 52×32 track with a sliding knob on the right. `card`
// wraps the row in an --s2 panel (canon §13 "row with label"). ──
const ToggleRow = styled.div<{ $op: number; $card?: boolean }>`
  display: flex;
  align-items: center;
  gap: ${(p) => (p.$card ? 14 : 12)}px;
  min-height: ${(p) => (p.$card ? 60 : 44)}px;
  cursor: pointer;
  opacity: ${(p) => p.$op};
  ${(p) => (p.$card ? 'background: var(--s2); border-radius: 18px; padding: 10px 12px 10px 16px; box-sizing: border-box;' : '')}
`
const ToggleMeta = styled.div`
  flex: 1;
  min-width: 0;
`
const ToggleTitle = styled.div<{ $card?: boolean }>`
  font-size: 14px;
  font-weight: ${(p) => (p.$card ? 700 : 600)};
  color: var(--on);
`
const ToggleSub = styled.div`
  font-size: 12px;
  color: var(--on-var);
`
const Track = styled.div<{ $on: boolean }>`
  width: 52px;
  height: 32px;
  flex: none;
  border-radius: 16px;
  position: relative;
  background: ${(p) => (p.$on ? 'var(--primary)' : 'var(--s3)')};
  box-shadow: ${(p) => (p.$on ? 'none' : 'inset 0 0 0 2px var(--outline)')};
  transition: background-color 0.15s var(--fx, ease);
`
const Knob = styled.div<{ $on: boolean }>`
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  left: ${(p) => (p.$on ? '24px' : '8px')};
  width: ${(p) => (p.$on ? '24px' : '16px')};
  height: ${(p) => (p.$on ? '24px' : '16px')};
  border-radius: 50%;
  background: ${(p) => (p.$on ? 'var(--on-primary)' : 'var(--on-var)')};
  transition:
    left 0.36s var(--sp-fast, ease),
    width 0.36s var(--sp-fast, ease),
    height 0.36s var(--sp-fast, ease);
  /* canon: the knob swells — off 16 → 20 on hover → 24 pressed; on 24 → 28 pressed */
  ${ToggleRow}:hover & {
    ${(p) => (p.$on ? '' : 'left: 6px; width: 20px; height: 20px;')}
  }
  ${ToggleRow}:active & {
    ${(p) => (p.$on ? 'left: 22px; width: 28px; height: 28px;' : 'left: 4px; width: 24px; height: 24px;')}
  }
`
export function Toggle({
  title,
  sub,
  on,
  onToggle,
  disabled,
  card,
}: {
  title: string
  sub?: string
  on: boolean
  onToggle: () => void
  disabled?: boolean
  card?: boolean
}) {
  return (
    // A switch to assistive tech (and to tests): its state, its name, and whether it can be used.
    <ToggleRow
      role="switch"
      aria-checked={on}
      aria-disabled={disabled || undefined}
      aria-label={title}
      $op={disabled ? 0.45 : 1}
      $card={card}
      onClick={disabled ? undefined : onToggle}
    >
      <ToggleMeta>
        <ToggleTitle $card={card}>{title}</ToggleTitle>
        {sub && <ToggleSub>{sub}</ToggleSub>}
      </ToggleMeta>
      <Track $on={on}>
        <Knob $on={on} />
      </Track>
    </ToggleRow>
  )
}

// ── Checkbox (cb §11): 22×22·r6, outline ring → --primary fill + check on; required draws a --crit ring. ──
const CheckBox = styled.div<{ $on: boolean; $required?: boolean }>`
  width: 22px;
  height: 22px;
  flex: none;
  box-sizing: border-box;
  border-radius: 6px;
  display: grid;
  place-items: center;
  background: ${(p) => (p.$on ? 'var(--primary)' : 'transparent')};
  box-shadow: ${(p) => (p.$on ? 'none' : `inset 0 0 0 2px ${p.$required ? 'var(--crit)' : 'var(--on-var)'}`)};
  transition: background-color 0.15s var(--fx, ease);
`
export function Check({ on, mixed, required }: { on: boolean; mixed?: boolean; required?: boolean }) {
  return (
    <CheckBox role="checkbox" aria-checked={mixed ? 'mixed' : on} $on={on || !!mixed} $required={required}>
      {mixed || on ? <Icon name={mixed ? 'remove' : 'check'} size={17} color="var(--on-primary)" /> : null}
    </CheckBox>
  )
}

// Select → ./inspectorSelect, Slider → ./inspectorSlider (split out for the 400-line cap); both are
// re-exported from the barrel at the bottom of this file so callers keep importing from './fields'.
export { Select, type SelectOption } from './select'

// ── MultiSelect (isMulti): an s2 card with a "Select all" header row + checkbox item rows. ──
const MultiCard = styled.div`
  border-radius: 16px;
  background: var(--s2);
  padding: 4px 0;
`
const MultiRow = styled.div<{ $divider?: boolean }>`
  min-height: 52px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px;
  cursor: pointer;
  ${(p) => (p.$divider ? 'box-shadow: inset 0 -1px 0 var(--outline); min-height: 44px;' : '')}
  &:hover {
    background: ${(p) => (p.$divider ? 'transparent' : 'var(--s3)')};
  }
`
const MultiMeta = styled.div`
  flex: 1;
  min-width: 0;
`
const MultiName = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: var(--on);
`
const MultiSub = styled.div`
  font-size: 11.5px;
  color: var(--on-var);
`
const AllTitle = styled.span`
  font-size: 14px;
  font-weight: 700;
  color: var(--on);
`
const AllCount = styled.span`
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--on-var);
`
const InUse = styled.span`
  font-size: 11px;
  font-weight: 700;
  color: var(--ok);
  background: var(--ok-c);
  padding: 2px 8px;
  border-radius: 8px;
`
export interface MultiItem {
  value: string
  name: string
  sub?: string
  current?: boolean
  /** A glyph before the name (an output's headphones / speaker). */
  icon?: string
}
export function MultiSelect({
  items,
  selected,
  onToggle,
  onAll,
  countLabel,
}: {
  items: MultiItem[]
  selected: string[]
  onToggle: (v: string) => void
  onAll: () => void
  countLabel: string
}) {
  const all = items.length > 0 && items.every((i) => selected.includes(i.value))
  const some = items.some((i) => selected.includes(i.value))
  return (
    <MultiCard>
      <MultiRow $divider onClick={onAll}>
        <Check on={all} mixed={some && !all} />
        <AllTitle>Select all</AllTitle>
        <AllCount>{countLabel}</AllCount>
      </MultiRow>
      {items.map((i) => (
        <MultiRow key={i.value} onClick={() => onToggle(i.value)}>
          <Check on={selected.includes(i.value)} />
          {i.icon && <Icon name={i.icon} size={20} color="var(--on-var)" />}
          <MultiMeta>
            <MultiName>{i.name}</MultiName>
            {i.sub && <MultiSub>{i.sub}</MultiSub>}
          </MultiMeta>
          {i.current && <InUse>In use</InUse>}
        </MultiRow>
      ))}
    </MultiCard>
  )
}

// ── Note (isNote): a tinted info/warn/ok row with a leading icon. ──
const NoteRow = styled.div<{ $bg: string; $fg: string }>`
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 10px 12px;
  border-radius: 14px;
  background: ${(p) => p.$bg};
  color: ${(p) => p.$fg};
  font-size: 12.5px;
  line-height: 1.45;
`
export type NoteTone = 'info' | 'warn' | 'ok'
const NOTE_TONE: Record<NoteTone, { bg: string; fg: string; icon: string }> = {
  info: { bg: 'var(--s2)', fg: 'var(--on-var)', icon: 'info' },
  warn: { bg: 'var(--warn-c)', fg: 'var(--warn)', icon: 'dangerous' },
  ok: { bg: 'var(--ok-c)', fg: 'var(--ok)', icon: 'check_circle' },
}
export function Note({ tone = 'info', icon, children }: { tone?: NoteTone; icon?: string; children: React.ReactNode }) {
  const t = NOTE_TONE[tone]
  return (
    <NoteRow $bg={t.bg} $fg={t.fg}>
      <Icon name={icon ?? t.icon} size={17} />
      <span>{children}</span>
    </NoteRow>
  )
}

// ── IconGrid (isIcons §10): 44px cells; rest r12 → selected r14 (--pc + 2px --primary ring). ──
const IconGridWrap = styled.div`
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
`
const IconCell = styled.button<{ $sel: boolean }>`
  aspect-ratio: 1;
  border: none;
  border-radius: ${(p) => (p.$sel ? '14px' : '12px')};
  background: ${(p) => (p.$sel ? 'var(--pc)' : 'var(--s2)')};
  box-shadow: ${(p) => (p.$sel ? 'inset 0 0 0 2px var(--primary)' : 'none')};
  color: ${(p) => (p.$sel ? 'var(--on-pc)' : 'var(--on)')};
  display: grid;
  place-items: center;
  cursor: pointer;
  transition:
    border-radius 0.23s var(--sp-fast, ease),
    background-color 0.15s var(--fx, ease);
  &:hover:not(:disabled) {
    filter: brightness(1.1);
  }
  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--s1), 0 0 0 4px var(--primary);
  }
  &:disabled {
    opacity: 0.4;
    color: var(--on-var);
    cursor: default;
  }
`
// A dashed trailing cell for adding a custom image/emoji, per canon §10.
const UploadCell = styled.button`
  aspect-ratio: 1;
  border: 1.5px dashed var(--outline);
  border-radius: 12px;
  background: transparent;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    border-color: var(--primary);
    color: var(--on);
  }
`
export interface IconGridImage {
  src: string
  title: string
  selected: boolean
  onPick: () => void
}

export function IconGrid({
  icons,
  value,
  onPick,
  onUpload,
  disabledIcons,
  image,
}: {
  icons: string[]
  value: string
  onPick: (n: string) => void
  onUpload?: () => void
  disabledIcons?: string[]
  /** A leading image cell (e.g. the app's own icon), selected on its own flag. */
  image?: IconGridImage
}) {
  return (
    <IconGridWrap>
      {image && (
        <IconCell $sel={image.selected} onClick={image.onPick} title={image.title}>
          <img src={image.src} alt="" style={{ width: 26, height: 26, objectFit: 'contain', borderRadius: 6 }} />
        </IconCell>
      )}
      {icons.map((n) => {
        const sel = n === value
        const dis = disabledIcons?.includes(n)
        return (
          <IconCell key={n} $sel={sel} disabled={dis} onClick={() => onPick(n)} title={n}>
            <Icon name={n} size={22} color={sel ? 'var(--on-pc)' : dis ? 'var(--on-var)' : 'var(--on)'} />
          </IconCell>
        )
      })}
      {onUpload && (
        <UploadCell onClick={onUpload} title="Custom image or emoji">
          <Icon name="add_photo_alternate" size={22} color="currentColor" />
        </UploadCell>
      )}
    </IconGridWrap>
  )
}

export { Slider } from './slider'
