'use client'
// The frame every text-like field shares: a label above, the control, then an error / counter / helper below.
// Field tokens (one family for TextField, TextArea, SecretField, SearchBar, Select, Stepper, PathField):
//   --vsl-field-height 44 · --vsl-field-radius 14 · --vsl-field-padding-x 14 · --vsl-field-font-size 14
//   --vsl-field-bg (--vsl-s2) · --vsl-field-bg-hover (--vsl-s3) · --vsl-field-ring (--vsl-primary)
//   --vsl-label-font-size 13.5 · --vsl-label-color · --vsl-helper-font-size 12 · --vsl-field-gap 7
// Parts: .vsl-field · __label · __required · __error · __error-icon · __meta · __helper.
import { createContext, type HTMLAttributes, type ReactNode, type Ref, useContext, useId } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, sc, type StyleProps } from '../system'
import './field.css'

/** Size presets shared by the fields: default h44 · medium h40 · small h36. */
export type FieldSize = 'default' | 'medium' | 'small'
const FIELD_H: Record<FieldSize, number> = { default: 44, medium: 40, small: 36 }
/** A local `--vsl-field-height` for a size preset (nothing for the default, so a global token still wins). */
export const fieldSizeVars = (size: FieldSize | undefined) =>
  size && size !== 'default' ? { '--vsl-field-height': sc(FIELD_H[size]) } : undefined

export interface FieldFrameProps extends StyleProps, NativeProps<HTMLAttributes<HTMLElement>, 'children'> {
  /** Text above the control. */
  label?: ReactNode
  /** Names the control of a built-in field without a visible label. */
  'aria-label'?: string
  /** Adds a red `*` after the label. */
  required?: boolean
  /** Grey hint below the control. */
  helper?: ReactNode
  /** Red message below the control — replaces the helper. */
  error?: ReactNode
  /** Shown below when there's no error (a counter, say) — wins over `helper`. */
  meta?: ReactNode
  /** The control's `id`: the label points at it (`<label htmlFor>`). Generated when left out — read it, and the
   * description id, in your own control with `useFieldControl()`. */
  htmlFor?: string
  /** `id` of the helper / error / counter line, for the control's `aria-describedby`. Generated when left out. */
  descriptionId?: string
  children: ReactNode
  ref?: Ref<HTMLElement>
}

export interface FieldControl {
  /** Put on the control: `id`. */
  id: string
  /** Put on the control: `aria-describedby` (undefined when there's no helper / error / counter). */
  describedBy: string | undefined
  required: boolean
  invalid: boolean
}
const FieldContext = createContext<FieldControl | null>(null)
/** Inside a `FieldFrame`: the ids and state your own control should carry (`id`, `aria-describedby`, …). */
export const useFieldControl = () => useContext(FieldContext)

/** Label + control + helper/error. Use it to give your own control the same frame as the built-in fields: give the
 * control `htmlFor` as its id (or read `useFieldControl()`), so the label and the description reach assistive tech. */
export function FieldFrame({
  label,
  required,
  helper,
  error,
  meta,
  htmlFor,
  descriptionId,
  children,
  ...props
}: FieldFrameProps) {
  const auto = useId()
  const id = htmlFor ?? `${auto}-control`
  const descId = descriptionId ?? `${auto}-desc`
  const hasMeta = meta != null && meta !== false
  const described = error || hasMeta || helper ? descId : undefined
  const { className, style, rest } = rootProps('vsl-field', props)
  return (
    <div {...(rest as object)} className={className} style={style}>
      {label != null && (
        <label className="vsl-field__label" htmlFor={id}>
          {label}
          {required && (
            <span className="vsl-field__required" aria-hidden>
              {' '}
              *
            </span>
          )}
        </label>
      )}
      <FieldContext.Provider value={{ id, describedBy: described, required: !!required, invalid: !!error }}>
        {children}
      </FieldContext.Provider>
      {error ? (
        <span className="vsl-field__error" id={descId} role="alert">
          <Icon className="vsl-field__error-icon" name="error" filled />
          {error}
        </span>
      ) : hasMeta ? (
        <span className="vsl-field__meta" id={descId}>
          {meta}
        </span>
      ) : helper ? (
        <span className="vsl-field__helper" id={descId}>
          {helper}
        </span>
      ) : null}
    </div>
  )
}
