'use client'
// v2 path / drop / shortcut controls (canon: Ref - Components §17 Folder & file select, §18 Drop area,
// §19 Shortcut recorder). A path pill with a Browse square that also accepts a dropped folder; a dashed
// drop zone for plugin folders/archives.
// Parts: .lz-path-field · __row · __pill[data-over][data-invalid] · __glyph · __text[data-set] · __browse ·
// __browse-icon · __error · __error-icon; .lz-drop-area[data-state] · __icon · __title · __sub[data-mono] · __browse ·
// __bar · __fill.
import { type CSSProperties, type HTMLAttributes, type ReactNode, type Ref, useState } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './files.css'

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
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-path-field', props)
  const [hover, setHover] = useState(false)
  const over = dragOver ?? hover
  return (
    <div {...lzRest} className={lzClass} style={lzStyle}>
      <div
        className="lz-path-field__row"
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
        <div className="lz-path-field__pill" data-over={over || undefined} data-invalid={error ? '' : undefined}>
          <Icon className="lz-path-field__glyph" name={glyph} />
          <span className="lz-path-field__text" data-set={value ? '' : undefined}>
            {over ? 'Drop a folder here' : value || placeholder}
          </span>
        </div>
        <button type="button" className="lz-path-field__browse" onClick={onBrowse} title="Browse" aria-label="Browse">
          <Icon className="lz-path-field__browse-icon" name="folder_open" />
        </button>
      </div>
      {error && (
        <span className="lz-path-field__error">
          <Icon className="lz-path-field__error-icon" name="error" />
          {error}
        </span>
      )}
    </div>
  )
}

// ── Drop area: a 150px dashed zone that accepts a dropped folder/archive. State drives border + tint. ──
export type DropState = 'idle' | 'over' | 'uploading' | 'success' | 'error' | 'disabled'
// The icon per state (uploading shows none — the bar carries it).
const DROP_ICON: Partial<Record<DropState, string>> = {
  idle: 'upload_file',
  over: 'download',
  success: 'check_circle',
  error: 'error',
  disabled: 'upload_file',
}
export interface DropAreaProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'state' | 'title' | 'sub' | 'progress' | 'onFiles' | 'onClick'> {
  state?: DropState
  title?: string
  sub?: ReactNode
  progress?: number
  onFiles?: (files: FileList) => void
  onClick?: () => void
  ref?: Ref<HTMLDivElement>
}

export function DropArea({ state, title, sub, progress = 0, onFiles, onClick, ...props }: DropAreaProps) {
  const { className: lzClass, style: lzStyle, rest: lzRest } = rootProps('lz-drop-area', props)
  const [over, setOver] = useState(false)
  const s: DropState = state ?? (over ? 'over' : 'idle')
  const ic = DROP_ICON[s]
  const t = title ?? (s === 'over' ? 'Release to install' : 'Drop a plugin')
  const sb =
    sub ??
    (s === 'idle' ? (
      <>
        folder · .zip · .streamDeckPlugin · or <span className="lz-drop-area__browse">browse</span>
      </>
    ) : null)
  return (
    <div
      data-state={s}
      {...lzRest}
      className={lzClass}
      style={lzStyle}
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
      {ic && <Icon className="lz-drop-area__icon" name={ic} />}
      <div className="lz-drop-area__title">{t}</div>
      {s === 'uploading' ? (
        <>
          <div className="lz-drop-area__bar">
            <div
              className="lz-drop-area__fill"
              style={{ '--_pct': `${Math.max(0, Math.min(100, progress * 100))}%` } as CSSProperties}
            />
          </div>
          <div className="lz-drop-area__sub" data-mono="">
            {Math.round(progress * 100)}%
          </div>
        </>
      ) : (
        sb && <div className="lz-drop-area__sub">{sb}</div>
      )}
    </div>
  )
}
