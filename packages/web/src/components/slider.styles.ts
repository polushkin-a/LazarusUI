// Slider's styled parts (kept apart so slider.tsx stays under the line cap). Colour tokens: the fill takes `tone`
// (default --primary); --lz-slider-rest paints the track after the handle (default --pc).
import styled from 'styled-components'
import { ftok, sc, fs } from '../system'

export const Wrap = styled.div<{ $w?: string }>`
  display: flex;
  flex-direction: column;
  gap: ${sc(6)};
  width: ${(p) => p.$w ?? '100%'};
`
export const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
`
export const HLabel = styled.span`
  font-size: ${ftok('label-font-size', 13.5)};
  font-weight: 600;
  color: var(--on);
`
export const Big = styled.span<{ $c: string }>`
  font-family: var(--font-mono);
  font-size: ${fs(20)};
  font-weight: 700;
  letter-spacing: -0.05em;
  color: ${(p) => p.$c};
`
export const Row = styled.div`
  display: flex;
  align-items: center;
  gap: ${sc(12)};
`
export const Track = styled.div`
  flex: 1;
  position: relative;
  height: ${sc(48)};
  display: flex;
  align-items: center;
  cursor: ew-resize;
  touch-action: none;
  border-radius: 999px;
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
`
export const Fill = styled.div<{ $pct: number; $c: string }>`
  position: absolute;
  left: 0;
  width: calc(${(p) => p.$pct}% - ${sc(7)});
  height: ${sc(32)};
  border-radius: 16px 6px 6px 16px;
  background: ${(p) => p.$c};
`
export const Rest = styled.div<{ $pct: number }>`
  position: absolute;
  right: 0;
  width: calc(${(p) => 100 - p.$pct}% - ${sc(7)});
  height: ${sc(32)};
  border-radius: 6px 16px 16px 6px;
  background: var(--lz-slider-rest, var(--pc));
`
export const EndDot = styled.div`
  position: absolute;
  right: ${sc(10)};
  width: ${sc(6)};
  height: ${sc(6)};
  border-radius: 50%;
  background: var(--primary);
`
export const Handle = styled.div<{ $pct: number; $drag: boolean; $c: string }>`
  position: absolute;
  left: calc(${(p) => p.$pct}% - 2.5px);
  width: ${(p) => (p.$drag ? 3 : 5)}px;
  height: ${sc(48)};
  border-radius: 3px;
  background: ${(p) => p.$c};
  transition: width 0.12s var(--fx, ease);
`
// A 3px tick dot: --on-primary over the fill, --on-var past the handle (canon §14).
export const Tick = styled.div<{ $pct: number; $over: boolean }>`
  position: absolute;
  left: calc(${(p) => p.$pct}% - 1.5px);
  width: ${sc(3)};
  height: ${sc(3)};
  border-radius: 50%;
  background: ${(p) => (p.$over ? 'var(--on-primary)' : 'var(--on-var)')};
  opacity: 0.6;
`
export const Bubble = styled.div<{ $pct: number }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  bottom: ${sc(44)};
  transform: translateX(-50%);
  height: ${sc(30)};
  padding: 0 ${sc(10)};
  border-radius: 15px;
  background: var(--on);
  color: var(--bg);
  font-family: var(--font-mono);
  font-size: ${fs(13)};
  font-weight: 700;
  display: flex;
  align-items: center;
  white-space: nowrap;
`
export const Readout = styled.span<{ $compact?: boolean }>`
  font-family: var(--font-mono);
  font-size: ${(p) => (p.$compact ? 13 : 15)}px;
  font-weight: 700;
  min-width: ${(p) => (p.$compact ? 44 : 48)}px;
  text-align: right;
  white-space: nowrap;
  color: var(--on);
`
export const Scale = styled.div`
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: ${fs(11)};
  color: var(--on-var);
`
// ── Compact pill (track 8, handle 3×24) ──
export const Pill = styled.div<{ $w?: string }>`
  height: ${sc(40)};
  box-sizing: border-box;
  border-radius: 20px;
  background: var(--s2);
  display: flex;
  align-items: center;
  gap: ${sc(12)};
  padding: 0 ${sc(14)};
  width: ${(p) => p.$w ?? '100%'};
`
export const CTrack = styled.div`
  flex: 1;
  height: ${sc(32)};
  position: relative;
  cursor: ew-resize;
  touch-action: none;
  border-radius: 999px;
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
`
export const CFill = styled.div<{ $pct: number }>`
  position: absolute;
  left: 0;
  top: ${sc(12)};
  height: ${sc(8)};
  width: calc(${(p) => p.$pct}% - ${sc(5)});
  border-radius: 4px 2px 2px 4px;
  background: var(--primary);
`
export const CRest = styled.div<{ $pct: number }>`
  position: absolute;
  right: 0;
  top: ${sc(12)};
  height: ${sc(8)};
  left: calc(${(p) => p.$pct}% + ${sc(5)});
  border-radius: 2px 4px 4px 2px;
  background: var(--lz-slider-rest, var(--pc));
`
// 3×24 at rest; thins and lengthens to 2×28 while dragging (canon compact "dragging").
export const CHandle = styled.div<{ $pct: number; $drag: boolean }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  top: ${(p) => (p.$drag ? 2 : 4)}px;
  width: ${(p) => (p.$drag ? 2 : 3)}px;
  height: ${(p) => (p.$drag ? 28 : 24)}px;
  margin-left: -1.5px;
  border-radius: 2px;
  background: var(--primary);
`
// ── Inline row (track 16, radii 8/3, handle 4×32) ──
export const ITrack = styled.div`
  flex: 1;
  height: ${sc(40)};
  position: relative;
  cursor: ew-resize;
  touch-action: none;
  border-radius: 999px;
  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }
`
export const IFill = styled.div<{ $pct: number; $c: string }>`
  position: absolute;
  left: 0;
  top: ${sc(12)};
  height: ${sc(16)};
  width: calc(${(p) => p.$pct}% - ${sc(5)});
  border-radius: 8px 3px 3px 8px;
  background: ${(p) => p.$c};
`
export const IRest = styled.div<{ $pct: number }>`
  position: absolute;
  right: 0;
  top: ${sc(12)};
  height: ${sc(16)};
  left: calc(${(p) => p.$pct}% + ${sc(5)});
  border-radius: 3px 8px 8px 3px;
  background: var(--lz-slider-rest, var(--pc));
`
export const IHandle = styled.div<{ $pct: number; $drag: boolean; $c: string }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  top: ${(p) => (p.$drag ? 2 : 4)}px;
  width: ${(p) => (p.$drag ? 3 : 4)}px;
  height: ${(p) => (p.$drag ? 36 : 32)}px;
  margin-left: -2px;
  border-radius: 2px;
  background: ${(p) => p.$c};
`
export const CBubble = styled.div<{ $pct: number }>`
  position: absolute;
  left: ${(p) => p.$pct}%;
  bottom: ${sc(36)};
  transform: translateX(-50%);
  height: ${sc(24)};
  padding: 0 ${sc(8)};
  border-radius: 12px;
  background: var(--on);
  color: var(--bg);
  font-family: var(--font-mono);
  font-size: ${fs(12)};
  font-weight: 700;
  display: flex;
  align-items: center;
  white-space: nowrap;
`
