import styled from 'styled-components'

export const CanvasContainer = styled.div<{ $width: number; $height: number }>`
  position: relative;
  width: ${(p) => p.$width}px;
  height: ${(p) => p.$height}px;
`

export const GuidesLayer = styled.div<{ $cols: number; $rows: number; $cell: number; $gap: number }>`
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(${(p) => p.$cols}, ${(p) => p.$cell}px);
  grid-template-rows: repeat(${(p) => p.$rows}, ${(p) => p.$cell}px);
  gap: ${(p) => p.$gap}px;
  pointer-events: none;
`

/** Canon grid guide: a quiet inset --outline ring at the tile radius. */
export const GuideCell = styled.div`
  border-radius: 24px;
  box-shadow: inset 0 0 0 1.5px var(--outline);
`

export const Placed = styled.div<{ $x: number; $y: number; $w: number; $h: number }>`
  position: absolute;
  left: 0;
  top: 0;
  transform: translate(${(p) => p.$x}px, ${(p) => p.$y}px);
  width: ${(p) => p.$w}px;
  height: ${(p) => p.$h}px;
`

export const TileWrapper = styled(Placed)<{ $selected: boolean }>`
  cursor: grab;
  border-radius: 24px;
  /* neighbours glide to their live-reflow (and post-drop / post-resize) cells on the canon spring */
  transition: transform 0.36s var(--sp-fast, ease);
  z-index: ${(p) => (p.$selected ? 10 : 'auto')};
  &:hover {
    z-index: ${(p) => (p.$selected ? 10 : 9)};
  }
`

export const PointerNone = styled.div`
  pointer-events: none;
  width: 100%;
  height: 100%;
`

/** The landing ghost under a dragged tile; position is painted on the ref each move. */
export const DragGhostSlot = styled.div<{ $w: number; $h: number }>`
  position: absolute;
  left: 0;
  top: 0;
  width: ${(p) => p.$w}px;
  height: ${(p) => p.$h}px;
  pointer-events: none;
  transition: transform 0.12s ease-out;
`

export const DragPortal = styled.div<{ $w: number; $h: number }>`
  position: fixed;
  top: 0;
  left: 0;
  transform-origin: top left;
  z-index: 9999;
  pointer-events: none;
  width: ${(p) => p.$w}px;
  height: ${(p) => p.$h}px;
`
