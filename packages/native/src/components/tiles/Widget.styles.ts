import styled from 'styled-components/native'
import { Tile } from '../Tile'

export const TileBase = styled(Tile)<{ $justifyContent?: string; $alignItems?: string }>`
  padding: 10px;
  padding-horizontal: 14px;
  flex-direction: row;
  align-items: ${(props) => props.$alignItems ?? 'center'};
  gap: 12px;
  justify-content: ${(props) => props.$justifyContent ?? 'flex-start'};
`

export const TileCol = styled(TileBase)`
  flex-direction: column;
  padding: 8px;
  gap: 8px;
`

export const FluidBox = styled.View`
  flex: 1;
  min-width: 0;
`

// v2 Tile canon: the tile heading is Onest, readable (13px / 600), normal case, full contrast — not the
// old tiny all-caps tracked label. Callers pass $bold for the 14px/700 headings (fps, graph, row).
export const LabelText = styled.Text<{ $color: string; $size?: number; $bold?: boolean }>`
  font-family: ${(props) => (props.$bold ? 'Onest_700Bold' : 'Onest_600SemiBold')};
  font-size: ${(props) => props.$size ?? 13}px;
  font-weight: ${(props) => (props.$bold ? 700 : 600)};
  color: ${(props) => props.$color};
`

export const UnitText = styled.Text<{ $color: string; $size?: number }>`
  font-family: 'Onest_600SemiBold';
  font-size: ${(props) => props.$size ?? 12}px;
  font-weight: 600;
  color: ${(props) => props.$color};
`

// v2 value: Geist Mono 700 with tight negative tracking (-6% of the size by default; callers override
// via $ls for fps -0.08, clock -0.07, fader -0.05).
export const ValueTextMono = styled.Text<{ $color: string; $size?: number; $lineHeight?: number; $ls?: number }>`
  font-family: 'GeistMono_700Bold';
  font-weight: 700;
  font-size: ${(props) => props.$size ?? 24}px;
  line-height: ${(props) => props.$lineHeight ?? (props.$size ?? 24) * 1.05}px;
  letter-spacing: ${(props) => (props.$ls ?? -0.06) * (props.$size ?? 24)}px;
  color: ${(props) => props.$color};
`
