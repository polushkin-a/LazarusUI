// v2 Select (canon: Ref - Components §09). A 44px --s2 pill that opens a floating --s1 popover (1px
// outline + drop shadow). The selected row is primary text + a right-aligned check (no fill); only the
// hovered row fills. Options carry optional icons, shortcut hints, group headers and a disabled flag.
// The select shows an error ring + message and a dependent/disabled note, can be `searchable` (an in-sheet
// filter box), and can pair with a Browse square via `onBrowse`.
import { useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'

const SelectWrap = styled.div<{ $op: number }>`
  opacity: ${(p) => p.$op};
`
const HeadRow = styled.div`
  display: flex;
  gap: 8px;
`
const SelectHead = styled.div<{ $open: boolean; $disabled: boolean }>`
  flex: 1;
  min-width: 0;
  height: 44px;
  border-radius: 14px;
  background: var(--s2);
  box-shadow: ${(p) => (p.$open ? 'inset 0 0 0 2px var(--primary)' : 'none')};
  display: flex;
  align-items: center;
  padding: 0 14px;
  gap: 10px;
  cursor: ${(p) => (p.$disabled ? 'not-allowed' : 'pointer')};
  transition: background-color 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$disabled ? 'var(--s2)' : 'var(--s3)')};
  }
`
const SelectValue = styled.span<{ $set: boolean }>`
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: ${(p) => (p.$set ? 600 : 500)};
  color: ${(p) => (p.$set ? 'var(--on)' : 'var(--on-var)')};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`
const Chevron = styled.span<{ $open: boolean }>`
  display: grid;
  place-items: center;
  color: var(--on-var);
  transform: rotate(${(p) => (p.$open ? '180deg' : '0deg')});
  transition: transform 0.36s var(--sp-fast, ease);
`
const BrowseSq = styled.button`
  width: 44px;
  height: 44px;
  flex: none;
  border: none;
  border-radius: 14px;
  background: var(--s3);
  color: var(--on);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    background: var(--primary);
    color: var(--on-primary);
  }
`
// Floating popover: --s1 + 1px outline + drop shadow.
const OptionsSheet = styled.div`
  margin-top: 6px;
  border-radius: 18px;
  background: var(--s1);
  box-shadow: 0 0 0 1px var(--outline), 0 14px 36px rgba(0, 0, 0, 0.28);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
`
const OptionRow = styled.div<{ $sel: boolean; $disabled?: boolean }>`
  min-height: 40px;
  padding-block: 4px;
  box-sizing: border-box;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px;
  font-size: 14px;
  font-weight: ${(p) => (p.$sel ? 700 : 500)};
  color: ${(p) => (p.$sel ? 'var(--primary)' : p.$disabled ? 'var(--on-var)' : 'var(--on)')};
  cursor: ${(p) => (p.$disabled ? 'not-allowed' : 'pointer')};
  opacity: ${(p) => (p.$disabled ? 0.45 : 1)};
  &:hover {
    background: ${(p) => (p.$disabled ? 'transparent' : 'var(--s2)')};
  }
`
const OptName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`
const OptHint = styled.span`
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--on-var);
`
const GroupHead = styled.div`
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--on-var);
  padding: 8px 10px 4px;
`
const SearchBox = styled.div`
  margin: 2px 2px 4px;
  height: 36px;
  box-sizing: border-box;
  border-radius: 12px;
  background: var(--s2);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
`
const SearchInp = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--on);
  font-family: var(--font-ui);
  font-size: 14px;
  &::placeholder {
    color: var(--on-var);
  }
`
const Empty = styled.div`
  padding: 14px 10px;
  text-align: center;
  font-size: 13px;
  color: var(--on-var);
`
const SelectNote = styled.div<{ $err?: boolean }>`
  font-size: 12px;
  margin-top: 6px;
  color: ${(p) => (p.$err ? 'var(--crit)' : 'var(--on-var)')};
  display: flex;
  align-items: center;
  gap: 5px;
`
export interface SelectOption {
  value: string
  label: string
  icon?: string
  /** A picture before the label (a game's art, a friend's avatar): a URL or data URI, drawn 28 px tall. */
  image?: string
  /** A second, quieter line under the label (hours played, status). */
  sub?: string
  hint?: string
  group?: string
  disabled?: boolean
}
// The option's picture: 28 px tall, up to 60 wide (wide art stays wide, an avatar stays square).
const Thumb = styled.img`
  height: 28px;
  max-width: 60px;
  border-radius: 6px;
  object-fit: cover;
  flex: none;
  background: var(--s3);
`
const OptText = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
`
const OptSub = styled.span`
  font-size: 11.5px;
  font-weight: 500;
  color: var(--on-var);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`
export function Select({
  value,
  placeholder,
  options,
  onPick,
  disabled,
  error,
  note,
  searchable,
  onBrowse,
}: {
  value: string
  placeholder: string
  options: SelectOption[]
  onPick: (v: string) => void
  disabled?: boolean
  error?: string
  note?: string
  searchable?: boolean
  onBrowse?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const current = options.find((o) => o.value === value)
  const shown = searchable && q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options
  const groups = [...new Set(shown.map((o) => o.group).filter(Boolean))] as string[]
  const headRing = error ? 'inset 0 0 0 2px var(--crit)' : open && !disabled ? 'inset 0 0 0 2px var(--primary)' : 'none'
  const close = () => {
    setOpen(false)
    setQ('')
  }
  const renderRow = (o: SelectOption) => {
    const sel = o.value === value
    return (
      <OptionRow
        key={o.value}
        $sel={sel}
        $disabled={o.disabled}
        onClick={() => {
          if (o.disabled) return
          onPick(o.value)
          close()
        }}
      >
        {o.image ? <Thumb src={o.image} alt="" /> : o.icon && <Icon name={o.icon} size={18} color="var(--on-var)" />}
        {o.sub ? (
          <OptText>
            <OptName>{o.label}</OptName>
            <OptSub>{o.sub}</OptSub>
          </OptText>
        ) : (
          <OptName>{o.label}</OptName>
        )}
        {o.hint && <OptHint>{o.hint}</OptHint>}
        {sel && <Icon name="check" size={19} color="var(--primary)" />}
      </OptionRow>
    )
  }
  return (
    <SelectWrap $op={disabled ? 0.45 : 1}>
      <HeadRow>
        <SelectHead
          style={{ boxShadow: headRing }}
          $open={open && !disabled}
          $disabled={!!disabled}
          // Closing forgets the query too — reopened, the list starts whole, not on a stale "No matches".
          onClick={() => !disabled && (open ? close() : setOpen(true))}
        >
          {current?.image ? (
            <Thumb src={current.image} alt="" />
          ) : (
            current?.icon && <Icon name={current.icon} size={18} color="var(--on-var)" />
          )}
          <SelectValue $set={!!current}>{current ? current.label : placeholder}</SelectValue>
          <Chevron $open={open && !disabled}>
            <Icon name="expand_more" size={22} />
          </Chevron>
        </SelectHead>
        {onBrowse && (
          <BrowseSq onClick={onBrowse} title="Browse">
            <Icon name="folder_open" size={21} color="currentColor" />
          </BrowseSq>
        )}
      </HeadRow>
      {open && !disabled && (
        <OptionsSheet>
          {searchable && (
            <SearchBox>
              <Icon name="search" size={18} color="var(--on-var)" />
              <SearchInp autoFocus value={q} placeholder="Search…" onChange={(e) => setQ(e.target.value)} />
            </SearchBox>
          )}
          {shown.length === 0 ? (
            <Empty>No matches</Empty>
          ) : groups.length > 0 ? (
            groups.map((g) => (
              <div key={g}>
                <GroupHead>{g}</GroupHead>
                {shown.filter((o) => o.group === g).map(renderRow)}
              </div>
            ))
          ) : (
            shown.map(renderRow)
          )}
        </OptionsSheet>
      )}
      {error ? (
        <SelectNote $err>
          <Icon name="error" size={15} color="var(--crit)" />
          {error}
        </SelectNote>
      ) : (
        note && <SelectNote>{note}</SelectNote>
      )}
    </SelectWrap>
  )
}
