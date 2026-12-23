'use client'
// path / drop controls. A path pill with a
// Browse square that also accepts a dropped file or folder; a dashed drop zone that is also a file-picker button.
// Parts: .vsl-path-field · __row · __pill[data-over][data-invalid] · __glyph · __text[data-set] · __browse ·
// __browse-icon · __error · __error-icon; .vsl-drop-area[data-state] · __icon · __action · __title · __sub[data-mono] ·
// __browse · __bar · __fill.
import { clamp } from '@vessel-ui/core'
import {
  type CSSProperties,
  type DragEvent,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useRef,
  useState,
} from 'react'
import { Icon } from '../Icon'
import { cx, type NativeProps, rootProps, type StyleProps } from '../system'
import './files.css'

/**
 * Drag-over state for a drop target. `dragleave` also fires when the pointer moves onto one of the target's own
 * children; only a leave to outside the target ends the hover (no flicker).
 */
function useDropTarget(onDrop: (files: FileList) => void, off?: boolean) {
  const [over, setOver] = useState(false)
  const handlers = off
    ? {}
    : {
        onDragOver: (e: DragEvent) => {
          e.preventDefault()
          if (!over) setOver(true)
        },
        onDragLeave: (e: DragEvent) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
        },
        onDrop: (e: DragEvent) => {
          e.preventDefault()
          setOver(false)
          if (e.dataTransfer.files.length) onDrop(e.dataTransfer.files)
        },
      }
  return { over, handlers }
}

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
  /** Show the drop state from outside (a window-level drag). Default: tracks drags over the field itself. */
  dragOver?: boolean
  onBrowse?: () => void
  /** A file or folder dropped on the field: its full path where the platform gives one (Electron's `File.path`),
   * else its name. */
  onDropPath?: (path: string) => void
  /** Texts (i18n). */
  labels?: { browse?: string; drop?: string }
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
  labels = {},
  ...props
}: PathFieldProps) {
  const { className: vslClass, style: vslStyle, rest: vslRest } = rootProps('vsl-path-field', props)
  const { over: hover, handlers } = useDropTarget((files) => {
    const f = files[0] as File & { path?: string }
    onDropPath?.(f.path || f.name)
  }, !onDropPath)
  const over = dragOver ?? hover
  const browse = labels.browse ?? 'Browse'
  return (
    <div {...vslRest} className={vslClass} style={vslStyle}>
      <div className="vsl-path-field__row" {...handlers}>
        <div className="vsl-path-field__pill" data-over={over || undefined} data-invalid={error ? '' : undefined}>
          <Icon className="vsl-path-field__glyph" name={glyph} filled />
          <span className="vsl-path-field__text" data-set={value ? '' : undefined}>
            {over ? (labels.drop ?? 'Drop it here') : value || placeholder}
          </span>
        </div>
        <button type="button" className="vsl-path-field__browse" onClick={onBrowse} title={browse} aria-label={browse}>
          <Icon className="vsl-path-field__browse-icon" name="folder_open" />
        </button>
      </div>
      {error && (
        <span className="vsl-path-field__error" role="alert">
          <Icon className="vsl-path-field__error-icon" name="error" filled />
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
  /** Drive the look from outside (upload progress, result). Default: idle, or `over` while something is dragged. */
  state?: DropState
  title?: ReactNode
  sub?: ReactNode
  /** 0–1 while `uploading`. */
  progress?: number
  /** Files dropped, or picked with the browse button. */
  onFiles?: (files: FileList) => void
  /** Replaces the built-in file picker (e.g. a native folder dialog). */
  onClick?: () => void
  /** The picker's file types (`.zip,image/*`). */
  accept?: string
  /** Let the picker take several files. */
  multiple?: boolean
  /** Texts (i18n). */
  labels?: { title?: string; over?: string; browse?: string }
  ref?: Ref<HTMLDivElement>
}

/**
 * A dashed zone files can be dropped on. The whole zone is also one button (keyboard and screen readers included)
 * that opens a file picker — or calls `onClick` for a picker of your own.
 */
export function DropArea({
  state,
  title,
  sub,
  progress = 0,
  onFiles,
  onClick,
  accept,
  multiple,
  labels = {},
  ...props
}: DropAreaProps) {
  const { className: vslClass, style: vslStyle, rest: vslRest } = rootProps('vsl-drop-area', props)
  const input = useRef<HTMLInputElement>(null)
  // An outside `state` drives the look; drops are refused only while the zone can't take one (disabled, uploading) —
  // elsewhere a refused drop would let the browser open the file itself.
  const { over, handlers } = useDropTarget((files) => onFiles?.(files), state === 'disabled' || state === 'uploading')
  const s: DropState = state === 'idle' || state === undefined ? (over ? 'over' : 'idle') : state
  const ic = DROP_ICON[s]
  const t = title ?? (s === 'over' ? (labels.over ?? 'Release to drop') : (labels.title ?? 'Drop files here'))
  const sb =
    sub ?? (s === 'idle' ? <span className="vsl-drop-area__browse">{labels.browse ?? 'or browse'}</span> : null)
  const pct = Math.round(clamp(progress, 0, 1) * 100)
  return (
    <div data-state={s} {...vslRest} className={vslClass} style={vslStyle} {...handlers}>
      {ic && <Icon className="vsl-drop-area__icon" name={ic} filled={s === 'success' || s === 'error'} />}
      <button
        type="button"
        className={cx('vsl-drop-area__action', 'vsl-unbutton')}
        disabled={s === 'disabled' || s === 'uploading'}
        onClick={() => (onClick ? onClick() : input.current?.click())}
      >
        <span className="vsl-drop-area__title" aria-live="polite">
          {t}
        </span>
      </button>
      {s === 'uploading' ? (
        <>
          <div
            className="vsl-drop-area__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label={typeof t === 'string' ? t : undefined}
          >
            <div className="vsl-drop-area__fill" style={{ '--_pct': `${pct}%` } as CSSProperties} />
          </div>
          <div className="vsl-drop-area__sub" data-mono="">
            {pct}%
          </div>
        </>
      ) : (
        sb && <div className="vsl-drop-area__sub">{sb}</div>
      )}
      {!onClick && (
        <input
          ref={input}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            if (e.target.files?.length) onFiles?.(e.target.files)
            e.target.value = '' // the same file again still reports
          }}
        />
      )}
    </div>
  )
}
