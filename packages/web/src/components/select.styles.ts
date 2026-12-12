// Select's styled parts (kept apart so select.tsx stays under the line cap). Tokens: the field family (./field) +
// --lz-menu-radius 18 · --lz-menu-bg · --lz-menu-shadow · --lz-option-height 40 · --lz-option-radius 12 ·
// --lz-select-max-height 320 · --lz-z-popover 1000.
import styled from 'styled-components'
import { ftok, rtok, sc, tok } from '../system'
import { fieldBg, fieldBgHover, fieldFs, fieldH, fieldPx, fieldR, fieldRing } from './field'

export const SelectWrap = styled.div<{ $op: number }>`
  position: relative;
  min-width: 0;
  opacity: ${(p) => p.$op};
`
export const HeadRow = styled.div`
  display: flex;
  gap: ${sc(8)};
`
export const SelectHead = styled.button<{ $open: boolean; $disabled: boolean }>`
  flex: 1;
  min-width: 0;
  height: ${fieldH};
  border: none;
  margin: 0;
  font-family: var(--font-ui);
  text-align: start;
  outline: none;
  border-radius: ${fieldR};
  background: ${fieldBg};
  box-shadow: ${(p) => (p.$open ? 'inset 0 0 0 2px var(--primary)' : 'none')};
  display: flex;
  align-items: center;
  padding: 0 ${fieldPx};
  gap: ${sc(10)};
  cursor: ${(p) => (p.$disabled ? 'not-allowed' : 'pointer')};
  transition: background-color 0.15s var(--fx);
  &:hover {
    background: ${(p) => (p.$disabled ? fieldBg : fieldBgHover)};
  }
  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${fieldRing} !important;
  }
`
export const SelectValue = styled.span<{ $set: boolean }>`
  flex: 1;
  min-width: 0;
  font-size: ${fieldFs};
  font-weight: ${(p) => (p.$set ? 600 : 500)};
  color: ${(p) => (p.$set ? 'var(--on)' : 'var(--on-var)')};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`
export const Chevron = styled.span<{ $open: boolean }>`
  display: grid;
  place-items: center;
  color: var(--on-var);
  transform: rotate(${(p) => (p.$open ? '180deg' : '0deg')});
  transition: transform 0.36s var(--sp-fast, ease);
`
export const BrowseSq = styled.button`
  width: ${fieldH};
  height: ${fieldH};
  flex: none;
  border: none;
  border-radius: ${fieldR};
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
export const OptionsSheet = styled.div<{ $floating?: boolean }>`
  margin-top: ${sc(6)};
  border-radius: ${rtok('menu-radius', 18)};
  background: var(--lz-menu-bg, var(--s1));
  box-shadow: 0 0 0 1px var(--outline), var(--lz-menu-shadow, 0 14px 36px rgba(0, 0, 0, 0.28));
  padding: ${sc(6)};
  display: flex;
  flex-direction: column;
  gap: ${sc(2)};
  box-sizing: border-box;
  max-height: var(--lz-select-max-height, ${sc(320)});
  overflow-y: auto;
  ${(p) => (p.$floating ? 'position: absolute; left: 0; right: 0; top: 100%; z-index: var(--lz-z-popover, 1000);' : '')}
`
export const OptionRow = styled.div<{ $sel: boolean; $disabled?: boolean }>`
  min-height: ${tok('option-height', 40)};
  box-sizing: border-box;
  border-radius: ${rtok('option-radius', 12)};
  display: flex;
  flex: none;
  align-items: center;
  gap: ${sc(10)};
  padding: ${sc(4)} ${sc(10)};
  outline: none;
  font-size: ${fieldFs};
  font-weight: ${(p) => (p.$sel ? 700 : 500)};
  color: ${(p) => (p.$sel ? 'var(--primary)' : p.$disabled ? 'var(--on-var)' : 'var(--on)')};
  cursor: ${(p) => (p.$disabled ? 'not-allowed' : 'pointer')};
  opacity: ${(p) => (p.$disabled ? 0.45 : 1)};
  &:hover,
  &:focus-visible {
    background: ${(p) => (p.$disabled ? 'transparent' : 'var(--s2)')};
  }
`
export const OptName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`
export const OptHint = styled.span`
  font-family: var(--font-mono);
  font-size: ${ftok('hint-font-size', 11.5)};
  color: var(--on-var);
`
export const GroupHead = styled.div`
  font-size: ${ftok('overline-font-size', 11)};
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--on-var);
  padding: ${sc(8)} ${sc(10)} ${sc(4)};
`
export const SearchBox = styled.div`
  margin: ${sc(2)} ${sc(2)} ${sc(4)};
  height: ${sc(36)};
  flex: none;
  box-sizing: border-box;
  border-radius: ${rtok('option-radius', 12)};
  background: var(--s2);
  display: flex;
  align-items: center;
  gap: ${sc(10)};
  padding: 0 ${fieldPx};
`
export const SearchInp = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--on);
  font-family: var(--font-ui);
  font-size: ${fieldFs};
  &::placeholder {
    color: var(--on-var);
  }
`
export const Empty = styled.div`
  padding: ${sc(14)} ${sc(10)};
  text-align: center;
  font-size: ${ftok('helper-font-size', 13)};
  color: var(--on-var);
`
export const SelectNote = styled.div<{ $err?: boolean }>`
  font-size: ${ftok('helper-font-size', 12)};
  margin-top: ${sc(6)};
  color: ${(p) => (p.$err ? 'var(--crit)' : 'var(--on-var)')};
  display: flex;
  align-items: center;
  gap: ${sc(5)};
`
// The option's picture: 28 px tall, up to 60 wide (wide art stays wide, an avatar stays square).
export const Thumb = styled.img`
  height: ${sc(28)};
  max-width: ${sc(60)};
  border-radius: ${rtok('thumb-radius', 6)};
  object-fit: cover;
  flex: none;
  background: var(--s3);
`
export const OptText = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
`
export const OptSub = styled.span`
  font-size: ${ftok('hint-font-size', 11.5)};
  font-weight: 500;
  color: var(--on-var);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`
