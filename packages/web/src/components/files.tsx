// v2 path / drop / shortcut controls (canon: Ref - Components §17 Folder & file select, §18 Drop area,
// §19 Shortcut recorder). A path pill with a Browse square that also accepts a dropped folder; a dashed
// drop zone for plugin folders/archives; a recorder that turns a key combo into keycaps.
import { type HTMLAttributes, type Ref, useState } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, sc, type StyleProps, fs } from '../system'

// ── Path field: a 44px pill (leading folder glyph + path) + a 44px Browse square; drop a folder onto it. ──
const PathRow = styled.div`
  display: flex;
  gap: ${sc(8)};
`
const PathPill = styled.div<{ $over: boolean; $err: boolean }>`
  flex: 1;
  min-width: 0;
  height: ${sc(44)};
  box-sizing: border-box;
  border-radius: 14px;
  display: flex;
  align-items: center;
  gap: ${sc(10)};
  padding: 0 ${sc(14)} 0 ${sc(12)};
  background: ${(p) => (p.$over ? 'var(--pc)' : 'var(--s2)')};
  border: ${(p) => (p.$over ? '1.5px dashed var(--primary)' : 'none')};
  box-shadow: ${(p) => (p.$err ? 'inset 0 0 0 2px var(--crit)' : 'none')};
`
const PathText = styled.span<{ $set: boolean }>`
  flex: 1;
  min-width: 0;
  font-family: ${(p) => (p.$set ? 'var(--font-mono)' : 'var(--font-ui)')};
  font-size: ${(p) => (p.$set ? 12.5 : 14)}px;
  color: ${(p) => (p.$set ? 'var(--on)' : 'var(--on-var)')};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`
const BrowseBtn = styled.button`
  width: ${sc(44)};
  height: ${sc(44)};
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
const ErrLine = styled.span`
  font-size: ${fs(12)};
  color: var(--crit);
  display: flex;
  align-items: center;
  gap: ${sc(5)};
`
export interface PathFieldProps
  extends StyleProps,
    NativeProps<
      HTMLAttributes<HTMLDivElement>,
      'value' | 'placeholder' | 'glyph' | 'error' | 'dragOver' | 'onBrowse' | 'onDropPath'
    > {
  value: string
  placeholder?: string
  glyph?: string
  error?: string
  dragOver?: boolean
  onBrowse?: () => void
  onDropPath?: (path: string) => void
  ref?: Ref<HTMLDivElement>
}

export function PathField({
  value,
  placeholder = 'Choose a folder',
  glyph = 'folder',
  error,
  dragOver,
  onBrowse,
  onDropPath,
  ...props
}: PathFieldProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-PathField', props)
  const [hover, setHover] = useState(false)
  const over = dragOver ?? hover
  return (
    <div {...lzRest} className={lzClass} style={{ display: 'flex', flexDirection: 'column', gap: sc(7), ...lzStyle }}>
      <PathRow
        onDragOver={(e) => {
          e.preventDefault()
          setHover(true)
        }}
        onDragLeave={() => setHover(false)}
        onDrop={(e) => {
          e.preventDefault()
          setHover(false)
          const f = e.dataTransfer.files[0]
          if (f) onDropPath?.((f as File & { path?: string }).path ?? f.name)
        }}
      >
        <PathPill $over={over} $err={!!error}>
          <Icon name={glyph} size={20} color={error ? 'var(--crit)' : 'var(--on-var)'} />
          <PathText $set={!!value}>{over ? 'Drop a folder here' : value || placeholder}</PathText>
        </PathPill>
        <BrowseBtn onClick={onBrowse} title="Browse">
          <Icon name="folder_open" size={21} color="currentColor" />
        </BrowseBtn>
      </PathRow>
      {error && (
        <ErrLine>
          <Icon name="error" size={15} color="var(--crit)" />
          {error}
        </ErrLine>
      )}
    </div>
  )
}

// ── Drop area: a 150px dashed zone that accepts a dropped folder/archive. State drives border + tint. ──
export type DropState = 'idle' | 'over' | 'uploading' | 'success' | 'error' | 'disabled'
const DROP: Record<DropState, { bd: string; bg: string; fg: string }> = {
  idle: { bd: 'var(--outline)', bg: 'transparent', fg: 'var(--on)' },
  over: { bd: 'var(--primary)', bg: 'var(--pc)', fg: 'var(--on-pc)' },
  uploading: { bd: 'var(--outline)', bg: 'transparent', fg: 'var(--on)' },
  success: { bd: 'var(--ok)', bg: 'var(--ok-c)', fg: 'var(--on)' },
  error: { bd: 'var(--crit)', bg: 'var(--crit-c)', fg: 'var(--on)' },
  disabled: { bd: 'var(--outline)', bg: 'transparent', fg: 'var(--on)' },
}
const Drop = styled.div<{ $s: DropState }>`
  height: ${sc(150)};
  box-sizing: border-box;
  border-radius: 22px;
  padding: 0 ${sc(20)};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${sc(6)};
  text-align: center;
  cursor: ${(p) => (p.$s === 'disabled' ? 'default' : 'pointer')};
  color: ${(p) => DROP[p.$s].fg};
  background: ${(p) => DROP[p.$s].bg};
  border: 2px dashed ${(p) => DROP[p.$s].bd};
  opacity: ${(p) => (p.$s === 'disabled' ? 0.4 : 1)};
  transform: ${(p) => (p.$s === 'over' ? 'scale(1.02)' : 'none')};
  transition:
    background-color 0.15s var(--fx),
    border-color 0.15s var(--fx),
    transform 0.15s var(--sp-fast);
`
const DropTitle = styled.div<{ $small?: boolean }>`
  font-size: ${(p) => (p.$small ? 13.5 : 14.5)}px;
  font-weight: 700;
`
const DropSub = styled.div<{ $inherit?: boolean }>`
  font-size: ${fs(12)};
  color: ${(p) => (p.$inherit ? 'inherit' : 'var(--on-var)')};
`
const DropBar = styled.div`
  width: 100%;
  height: ${sc(6)};
  border-radius: 3px;
  background: var(--track);
  overflow: hidden;
  margin-top: ${sc(6)};
`
const DropFill = styled.div<{ $pct: number }>`
  height: 100%;
  width: ${(p) => p.$pct}%;
  border-radius: 3px;
  background: var(--primary);
`
// Icon + its colour per state (uploading shows none — the bar carries it).
const DROP_ICON: Partial<Record<DropState, [string, string]>> = {
  idle: ['upload_file', 'var(--on-var)'],
  over: ['download', 'var(--on-pc)'],
  success: ['check_circle', 'var(--ok)'],
  error: ['error', 'var(--crit)'],
  disabled: ['upload_file', 'var(--on-var)'],
}
export interface DropAreaProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'state' | 'title' | 'sub' | 'progress' | 'onFiles' | 'onClick'> {
  state?: DropState
  title?: string
  sub?: React.ReactNode
  progress?: number
  onFiles?: (files: FileList) => void
  onClick?: () => void
  ref?: Ref<HTMLDivElement>
}

export function DropArea({ state, title, sub, progress = 0, onFiles, onClick, ...props }: DropAreaProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-DropArea', props)
  const [over, setOver] = useState(false)
  const s: DropState = state ?? (over ? 'over' : 'idle')
  const ic = DROP_ICON[s]
  const t = title ?? (s === 'over' ? 'Release to install' : 'Drop a plugin')
  const sb =
    sub ??
    (s === 'idle' ? (
      <>
        folder · .zip · .streamDeckPlugin · or <span style={{ color: 'var(--primary)', fontWeight: 700 }}>browse</span>
      </>
    ) : null)
  return (
    <Drop
      {...lzRest}
      className={lzClass}
      style={lzStyle}
      $s={s}
      onClick={s === 'disabled' ? undefined : onClick}
      onDragOver={(e) => {
        if (state) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => !state && setOver(false)}
      onDrop={(e) => {
        if (state) return
        e.preventDefault()
        setOver(false)
        if (e.dataTransfer.files.length) onFiles?.(e.dataTransfer.files)
      }}
    >
      {ic && <Icon name={ic[0]} size={s === 'over' ? 32 : 30} color={ic[1]} />}
      <DropTitle $small={s === 'uploading'}>{t}</DropTitle>
      {s === 'uploading' ? (
        <>
          <DropBar>
            <DropFill $pct={Math.max(0, Math.min(100, progress * 100))} />
          </DropBar>
          <DropSub style={{ fontFamily: 'var(--font-mono)' }}>{Math.round(progress * 100)}%</DropSub>
        </>
      ) : (
        sb && <DropSub $inherit={s === 'over'}>{sb}</DropSub>
      )}
    </Drop>
  )
}
