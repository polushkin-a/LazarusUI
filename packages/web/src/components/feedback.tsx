// v2 status & feedback (canon: Ref - Components §21 Badges, §22 Toasts, §23 Tooltip, §24 Progress).
import styled from 'styled-components'
import { Icon } from '../Icon'

export type Tone = 'pc' | 'primary' | 'alert' | 'ok' | 'warn' | 'crit' | 'tertiary' | 'neutral'
const TONE: Record<Tone, { bg: string; fg: string }> = {
  pc: { bg: 'var(--pc)', fg: 'var(--on-pc)' },
  primary: { bg: 'var(--primary)', fg: 'var(--on-primary)' },
  alert: { bg: 'var(--crit)', fg: 'var(--on-status)' },
  ok: { bg: 'var(--ok-c)', fg: 'var(--ok)' },
  warn: { bg: 'var(--warn-c)', fg: 'var(--warn)' },
  crit: { bg: 'var(--crit-c)', fg: 'var(--crit)' },
  tertiary: { bg: 'var(--tc)', fg: 'var(--on-tc)' },
  neutral: { bg: 'var(--s3)', fg: 'var(--on-var)' },
}

// ── Badge: a count/label pill. `compact` is the 20px mono count; otherwise a 24px chip with an icon. ──
const BadgePill = styled.span<{ $tone: Tone; $compact: boolean; $mono: boolean }>`
  height: ${(p) => (p.$compact ? 20 : 24)}px;
  box-sizing: border-box;
  padding: 0 ${(p) => (p.$compact ? 10 : 9)}px;
  border-radius: ${(p) => (p.$compact ? 10 : 12)}px;
  background: ${(p) => TONE[p.$tone].bg};
  color: ${(p) => TONE[p.$tone].fg};
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: ${(p) => (p.$mono ? 'var(--font-mono)' : 'var(--font-ui)')};
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
`
export function Badge({
  children,
  tone = 'neutral',
  icon,
  compact,
  mono,
}: {
  children: React.ReactNode
  tone?: Tone
  icon?: string
  compact?: boolean
  mono?: boolean
}) {
  return (
    <BadgePill $tone={tone} $compact={!!compact} $mono={!!mono}>
      {icon && <Icon name={icon} size={14} color={TONE[tone].fg} />}
      {children}
    </BadgePill>
  )
}

// ── Status dot: a coloured dot with a soft ring + label. ──
const DotRow = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 600;
  color: var(--on);
`
const Dot = styled.span<{ $c: string; $ring: string }>`
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background: ${(p) => p.$c};
  box-shadow: 0 0 0 3px ${(p) => p.$ring};
`
export function StatusDot({ tone = 'ok', children }: { tone?: 'ok' | 'warn' | 'crit'; children?: React.ReactNode }) {
  const c = `var(--${tone})`
  return (
    <DotRow>
      <Dot $c={c} $ring={`var(--${tone}-c)`} />
      {children}
    </DotRow>
  )
}

// ── Toast: --s3 card bordered by level, icon chip, title + text, close, and a 5 s progress bar. ──
type ToastLevel = 'info' | 'ok' | 'warn' | 'crit'
const LEVEL: Record<ToastLevel, { ring: string; chipBg: string; chipFg: string; icon: string; bar: string }> = {
  info: { ring: 'var(--primary)', chipBg: 'var(--pc)', chipFg: 'var(--on-pc)', icon: 'info', bar: 'var(--primary)' },
  ok: { ring: 'var(--ok)', chipBg: 'var(--ok-c)', chipFg: 'var(--ok)', icon: 'check_circle', bar: 'var(--ok)' },
  warn: { ring: 'var(--warn)', chipBg: 'var(--warn-c)', chipFg: 'var(--warn)', icon: 'warning', bar: 'var(--warn)' },
  crit: { ring: 'var(--crit)', chipBg: 'var(--crit-c)', chipFg: 'var(--crit)', icon: 'error', bar: 'var(--crit)' },
}
const ToastCard = styled.div<{ $ring: string }>`
  width: 340px;
  max-width: 100%;
  box-sizing: border-box;
  border-radius: 20px;
  background: var(--s3);
  border: 1.5px solid ${(p) => p.$ring};
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.22);
  overflow: hidden;
`
const ToastBody = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 8px 10px 12px;
`
const ToastChip = styled.div<{ $bg: string }>`
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 12px;
  background: ${(p) => p.$bg};
  display: grid;
  place-items: center;
`
const ToastMeta = styled.div`
  flex: 1;
  min-width: 0;
  padding-top: 1px;
`
const ToastTitle = styled.div`
  font-family: var(--font-ui);
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--on);
`
const ToastText = styled.div`
  font-size: 12.5px;
  color: var(--on-var);
  line-height: 1.4;
  margin-top: 2px;
`
const ToastAction = styled.button`
  height: 30px;
  align-self: center;
  border: none;
  background: transparent;
  padding: 0 10px;
  border-radius: 15px;
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 700;
  color: var(--primary);
  cursor: pointer;
  &:hover {
    background: var(--s2);
  }
`
const ToastClose = styled.button`
  width: 30px;
  height: 30px;
  flex: none;
  border: none;
  background: transparent;
  border-radius: 15px;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    color: var(--on);
    background: var(--s2);
  }
`
const ToastBarTrack = styled.div`
  height: 3px;
  margin: 0 14px 10px;
  border-radius: 2px;
  background: var(--track);
  overflow: hidden;
`
const ToastBar = styled.div<{ $c: string; $pct: number; $auto?: boolean; $dur: number }>`
  height: 3px;
  width: ${(p) => (p.$auto ? '100%' : `${p.$pct}%`)};
  border-radius: 2px;
  background: ${(p) => p.$c};
  transform-origin: left;
  ${(p) => (p.$auto ? `animation: lzToastBar ${p.$dur}s linear forwards;` : '')}
`
export function Toast({
  level = 'info',
  title,
  text,
  progress = 1,
  auto,
  duration = 5,
  action,
  onClose,
}: {
  level?: ToastLevel
  title: string
  text?: string
  progress?: number
  auto?: boolean
  duration?: number
  action?: { label: string; onClick: () => void }
  onClose?: () => void
}) {
  const l = LEVEL[level]
  return (
    <ToastCard $ring={l.ring}>
      <ToastBody>
        <ToastChip $bg={l.chipBg}>
          <Icon name={l.icon} size={20} color={l.chipFg} />
        </ToastChip>
        <ToastMeta>
          <ToastTitle>{title}</ToastTitle>
          {text && <ToastText>{text}</ToastText>}
        </ToastMeta>
        {action && <ToastAction onClick={action.onClick}>{action.label}</ToastAction>}
        <ToastClose onClick={onClose} title="Dismiss">
          <Icon name="close" size={18} color="currentColor" />
        </ToastClose>
      </ToastBody>
      <ToastBarTrack>
        <ToastBar $c={l.bar} $pct={Math.max(0, Math.min(100, progress * 100))} $auto={auto} $dur={duration} />
      </ToastBarTrack>
    </ToastCard>
  )
}

// ── Tooltip: a hovered hint bubble with an optional shortcut keycap. ──
const TipWrap = styled.span`
  position: relative;
  display: inline-flex;
  &:hover > span[data-tip] {
    opacity: 1;
    transform: translate(-50%, -6px);
  }
`
const Bubble = styled.span`
  position: absolute;
  left: 50%;
  bottom: 100%;
  transform: translate(-50%, 0);
  opacity: 0;
  pointer-events: none;
  height: 30px;
  padding: 0 10px;
  border-radius: 10px;
  background: var(--s3);
  box-shadow: 0 0 0 1px var(--outline), 0 8px 20px rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  font-family: var(--font-ui);
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  color: var(--on);
  transition: opacity 0.12s var(--fx), transform 0.12s var(--sp-fast);
  z-index: 20;
`
const TipKey = styled.span`
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--on-var);
  margin-left: 8px;
`
export function Tooltip({
  label,
  shortcut,
  children,
}: {
  label: string
  shortcut?: string
  children: React.ReactNode
}) {
  return (
    <TipWrap>
      <Bubble data-tip>
        {label}
        {shortcut && <TipKey>{shortcut}</TipKey>}
      </Bubble>
      {children}
    </TipWrap>
  )
}

// ── Progress: a determinate/indeterminate bar, a spinner, and a skeleton block. ──
const BarTrack = styled.div<{ $w: number }>`
  width: ${(p) => p.$w}px;
  max-width: 100%;
  height: 6px;
  border-radius: 3px;
  background: var(--track);
  overflow: hidden;
  position: relative;
`
const BarFill = styled.div<{ $pct: number }>`
  height: 100%;
  width: ${(p) => p.$pct}%;
  border-radius: 3px;
  background: var(--primary);
`
const BarIndet = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  width: 35%;
  border-radius: 3px;
  background: var(--primary);
  animation: lzIndet 1.3s ease-in-out infinite;
`
export function Progress({ value, width = 240 }: { value?: number; width?: number }) {
  return (
    <BarTrack $w={width}>
      {value == null ? <BarIndet /> : <BarFill $pct={Math.max(0, Math.min(100, value * 100))} />}
    </BarTrack>
  )
}

const Shimmer = styled.div<{ $w: string; $h: number; $r: number }>`
  width: ${(p) => p.$w};
  height: ${(p) => p.$h}px;
  border-radius: ${(p) => p.$r}px;
  background: linear-gradient(90deg, var(--s2) 25%, var(--s3) 50%, var(--s2) 75%);
  background-size: 200% 100%;
  animation: lzShimmer 1.3s linear infinite;
`
export function Skeleton({
  width = '100%',
  height = 16,
  radius = 8,
}: {
  width?: string
  height?: number
  radius?: number
}) {
  return <Shimmer $w={width} $h={height} $r={radius} />
}

// A flowing wave line (28px period, drawn 1:1 so the wavelength reads gently) — used while streaming.
const WAVELEN = 476
const WAVE = (() => {
  let d = 'M 0 5'
  for (let x = 0; x <= WAVELEN; x += 1) d += ` L ${x} ${(5 + Math.sin((x / 28) * Math.PI * 2) * 1.9).toFixed(2)}`
  return d
})()
const WaveBox = styled.div<{ $w: number }>`
  width: ${(p) => p.$w}px;
  max-width: 100%;
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  position: relative;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 3px, #000 calc(100% - 3px), transparent);
  mask-image: linear-gradient(90deg, transparent 0, #000 3px, #000 calc(100% - 3px), transparent);
`
export function WaveProgress({ width = 150, color = 'var(--primary)' }: { width?: number; color?: string }) {
  return (
    <WaveBox $w={width}>
      <svg
        viewBox={`0 0 ${WAVELEN} 10`}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: WAVELEN,
          height: 10,
          animation: 'lzWave 1.4s linear infinite',
        }}
      >
        <path d={WAVE} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </WaveBox>
  )
}

// Morph loader — a blob that liquid-morphs its corners (lzMorph). `container` sits it on a --pc tile.
const Morph = styled.span<{ $size: number; $c: string }>`
  display: inline-block;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  background: ${(p) => p.$c};
  animation: lzMorph 2s ease-in-out infinite;
`
const PcTile = styled.span`
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 14px;
  background: var(--pc);
  display: grid;
  place-items: center;
`
export function Loader({ size = 20, container }: { size?: number; container?: boolean }) {
  if (container) {
    return (
      <PcTile>
        <Morph $size={20} $c="var(--on-pc)" />
      </PcTile>
    )
  }
  return <Morph $size={size} $c="var(--primary)" />
}
