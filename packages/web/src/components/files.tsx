'use client'
// path / drop controls. A path pill with a
// Browse square that also accepts a dropped file or folder; a dashed drop zone that is also a file-picker button.
// Parts: .vsl-path-field[data-disabled] · __row · __pill[data-over][data-invalid] · __icon · __text[data-set] · __browse ·
// __browse-icon; .vsl-drop-area[data-state] · __icon · __action · __title · __sub[data-mono] ·
// __browse · __bar · __fill.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { percent } from '@unspoken/vessel-ui-core/internal'
import {
  type CSSProperties,
  type DragEvent,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useId,
  useRef,
  useState,
} from 'react'
import { Icon, type IconSource } from '../Icon'
import { FormValue, RequiredCheck, useDisabled } from '../form'
import { cx, type NativeProps, rootProps, type StyleProps, useMergedRef, shows } from '../system'
import { ControlFrame, type ControlFrameProps } from './field'
import './files.css'

/**
 * Drag-over state for a drop target. `dragleave` also fires when the pointer moves onto one of the target's own
 * children; only a leave to outside the target ends the hover (no flicker).
 */
function useDropTarget(onDrop: ((files: FileList) => void) | undefined, off?: boolean) {
  const [over, setOver] = useState(false)
  // Turned off it still takes the event: the browser would open the file in place of the page, or next to it.
  const refuse = (e: DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'none'
  }
  const handlers = !onDrop
    ? {}
    : off
      ? { onDragOver: refuse, onDrop: refuse }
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

/** Whether a file is one of the types an `<input accept>` lists: `.png`, `image/*`, `application/pdf`. */
function isAccepted(file: File, accept?: string): boolean {
  const types = (accept ?? '').split(',').flatMap((t) => t.trim().toLowerCase() || [])
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return (
    !types.length ||
    types.some((t) => {
      if (t.startsWith('.')) return name.endsWith(t)
      if (t.endsWith('/*')) return type.startsWith(t.slice(0, -1))
      return t === type
    })
  )
}

export interface PathFieldProps
  extends StyleProps,
    ControlFrameProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, never> {
  value: string
  placeholder?: string
  /** Default `folder`. */
  icon?: IconSource
  /** Show the drop state from outside (a window-level drag). Default: tracks drags over the field itself. */
  dragOver?: boolean
  /** Opens your picker. Omit to hide the button (a field that only takes drops). */
  onBrowse?: () => void
  /** A file or folder dropped on the field: its name, and the file itself. A browser tells no more; in Electron
   * `webUtils.getPathForFile(file)` gives the full path. */
  onDropPath?: (name: string, file: File) => void
  disabled?: boolean
  /** Submits the path with a `<form>` under this name. */
  name?: string
  /** Its texts. */
  labels?: LabelsOf<'pathField'>
  ref?: Ref<HTMLDivElement>
}

/** A path and a button that opens the app's own picker. A file or a folder can be dropped on it. */
export function PathField({
  value,
  placeholder,
  icon = 'folder',
  dragOver,
  onBrowse,
  onDropPath,
  disabled: off,
  name,
  labels: own,
  ...props
}: PathFieldProps) {
  const labels = useLabels('pathField', own)
  const [disabled, probe] = useDisabled(off)
  const textId = useId()
  const { over: hover, handlers } = useDropTarget(
    onDropPath &&
      ((files) => {
        const f = files[0] as File
        onDropPath(f.name, f)
      }),
    disabled,
  )
  const over = !disabled && (dragOver ?? hover)
  const browse = labels.browse
  return (
    <ControlFrame name="vsl-path-field" props={props}>
      {({ className, style, rest, a11y }) => (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out as the row this is
        <div role="group" data-disabled={disabled || undefined} {...rest} {...a11y} className={className} style={style}>
          <div className="vsl-path-field__row" {...handlers}>
            <div
              className="vsl-path-field__pill"
              data-over={over || undefined}
              data-invalid={props.error ? '' : undefined}
            >
              <Icon className="vsl-path-field__icon" name={icon} filled />
              <span className="vsl-path-field__text" id={textId} data-set={value ? '' : undefined}>
                {over ? labels.drop : value || (placeholder ?? labels.placeholder)}
              </span>
            </div>
            {onBrowse && (
              <button
                type="button"
                className="vsl-path-field__browse"
                onClick={onBrowse}
                disabled={disabled}
                title={browse}
                aria-label={browse}
                aria-describedby={[textId, a11y['aria-describedby']].filter(Boolean).join(' ')}
              >
                <Icon className="vsl-path-field__browse-icon" name="folder_open" />
              </button>
            )}
          </div>
          <FormValue name={name} value={value || undefined} disabled={disabled} probe={probe} />
          {props.required && <RequiredCheck on={!!value} disabled={disabled} />}
        </div>
      )}
    </ControlFrame>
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
  /** Files dropped, or picked with the browse button: of the types in `accept`, one unless `multiple`. */
  onFiles?: (files: File[]) => void
  /** Files it didn't take: of another type, or more than one without `multiple`. */
  onReject?: (files: File[]) => void
  /** Replaces the built-in file picker (e.g. a native folder dialog). */
  onClick?: () => void
  /** File types it takes, as of an `<input>`: `.zip,image/*`. Default: any. */
  accept?: string
  /** Takes several files at once. */
  multiple?: boolean
  /** Its texts. */
  labels?: LabelsOf<'dropArea'>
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
  onReject,
  onClick,
  accept,
  multiple,
  labels: own,
  ref,
  ...props
}: DropAreaProps) {
  const labels = useLabels('dropArea', own)
  const { className: vslClass, style: vslStyle, rest: vslRest } = rootProps('vsl-drop-area', props)
  const input = useRef<HTMLInputElement>(null)
  // An outside `state` drives the look; drops are refused only while the zone can't take one (disabled, uploading) —
  // elsewhere a refused drop would let the browser open the file itself.
  const [around, probe] = useDisabled()
  const root = useMergedRef(ref, probe)
  const given = around ? 'disabled' : state
  // Picked files, too: `accept` only filters what the system's dialog shows, and a user can turn that off.
  const take = (list: FileList) => {
    const files = [...list]
    const fit = files.filter((f) => isAccepted(f, accept))
    const taken = multiple ? fit : fit.slice(0, 1)
    const refused = files.filter((f) => !taken.includes(f))
    if (taken.length) onFiles?.(taken)
    if (refused.length) onReject?.(refused)
  }
  const { over, handlers } = useDropTarget(take, given === 'disabled' || given === 'uploading')
  const s: DropState = given === 'idle' || given === undefined ? (over ? 'over' : 'idle') : given
  const ic = DROP_ICON[s]
  const t = title ?? (s === 'over' ? labels.over : labels.title)
  const sb = sub ?? (s === 'idle' ? <span className="vsl-drop-area__browse">{labels.browse}</span> : null)
  const pct = Math.round(percent(progress) ?? 0)
  return (
    <div ref={root} data-state={s} {...vslRest} className={vslClass} style={vslStyle} {...handlers}>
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
        shows(sb) && <div className="vsl-drop-area__sub">{sb}</div>
      )}
      {!onClick && (
        <input
          ref={input}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            if (e.target.files) take(e.target.files)
            e.target.value = '' // the same file again still reports
          }}
        />
      )}
    </div>
  )
}
