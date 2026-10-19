// v2 page strip (canon: PC - Home, under the deck). The big page selector: a 64 --s1 pill of 34×52 page cards
// (current = --pc + 2px --primary ring, a drop target while dragging = --primary) and a dashed "add page" card.
// The small dots inside the phone are the grid's own PageDots — this is the PC-scale control.
import styled from 'styled-components'
import { Icon } from '../Icon'

const Strip = styled.div`
  height: 64px;
  box-sizing: border-box;
  padding: 6px;
  border-radius: 24px;
  background: var(--s1);
  display: inline-flex;
  align-items: center;
  gap: 6px;
`
const Card = styled.button<{ $on: boolean; $hot: boolean }>`
  width: 34px;
  height: 52px;
  box-sizing: border-box;
  padding: 5px;
  border: none;
  border-radius: 12px;
  background: ${(p) => (p.$hot ? 'var(--primary)' : p.$on ? 'var(--pc)' : 'var(--s2)')};
  box-shadow: ${(p) => (p.$on ? '0 0 0 2px var(--primary)' : 'none')};
  color: ${(p) => (p.$hot ? 'var(--on-primary)' : p.$on ? 'var(--on-pc)' : 'var(--on-var)')};
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition:
    box-shadow 0.23s var(--fx),
    background-color 0.23s var(--fx),
    transform 0.36s var(--sp-fast);
  &:hover {
    filter: brightness(1.12);
  }
  &:active {
    transform: scale(0.92);
  }
`
const Add = styled.button`
  width: 34px;
  height: 52px;
  border: none;
  border-radius: 12px;
  background: transparent;
  box-shadow: inset 0 0 0 1.5px var(--outline);
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    background: var(--s2);
    color: var(--on);
  }
`

export function PageStrip({
  pages,
  page,
  onPage,
  onAdd,
  hot,
  label = (i) => String(i + 1),
  title = (i) => `Page ${i + 1}`,
}: {
  pages: number
  page: number
  onPage: (i: number) => void
  onAdd?: () => void
  /** The page a dragged tile would land on (lights --primary). */
  hot?: number | null
  label?: (i: number) => string
  title?: (i: number) => string
}) {
  return (
    <Strip>
      {Array.from({ length: pages }, (_, i) => (
        <Card key={i} $on={i === page} $hot={i === hot} title={title(i)} onClick={() => onPage(i)}>
          {label(i)}
        </Card>
      ))}
      {onAdd && (
        <Add title="Add page" onClick={onAdd}>
          <Icon name="add" size={20} color="currentColor" />
        </Add>
      )}
    </Strip>
  )
}
