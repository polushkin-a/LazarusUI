'use client'
// The frame every text-like field shares: a label above, the control, then an error / counter / helper below.
// Field tokens (one family for TextField, TextArea, SecretField, SearchBar, Select, Stepper, PathField):
//   --vsl-field-height 44 · --vsl-field-radius 14 · --vsl-field-padding-x 14 · --vsl-field-font-size 14
//   --vsl-field-bg (--vsl-s2) · --vsl-field-bg-hover (--vsl-s3) · --vsl-field-ring (--vsl-primary)
//   --vsl-field-edge (--vsl-edge): the 1px line around it at rest
//   --vsl-label-font-size 13.5 · --vsl-label-color · --vsl-helper-font-size 12 · --vsl-field-gap 7
// Parts: .vsl-field[data-inline] · __label · __required · __error · __error-icon · __meta · __helper.
import {
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useContext,
  useId,
} from 'react'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, sc, type StyleProps } from '../system'
import './field.css'

/** Size presets shared by the fields: default h44 · medium h40 · small h36. */
export type FieldSize = 'default' | 'medium' | 'small'
const FIELD_H: Record<FieldSize, number> = { default: 44, medium: 40, small: 36 }
/** A local `--vsl-field-height` for a size preset (nothing for the default, so a global token still wins). */
export const fieldSizeVars = (size: FieldSize | undefined) =>
  size && size !== 'default' ? { '--vsl-field-height': sc(FIELD_H[size]) } : undefined

/** The line under a control: its error, else a counter, else its hint. */
function FieldNote({
  id,
  error,
  meta,
  helper,
}: {
  id: string
  error?: ReactNode
  meta?: ReactNode
  helper?: ReactNode
}) {
  if (error)
    return (
      <span className="vsl-field__error" id={id} role="alert">
        <Icon className="vsl-field__error-icon" name="error" filled />
        {error}
      </span>
    )
  if (meta != null && meta !== false)
    return (
      <span className="vsl-field__meta" id={id}>
        {meta}
      </span>
    )
  return helper ? (
    <span className="vsl-field__helper" id={id}>
      {helper}
    </span>
  ) : null
}

export const REQUIRED = (
  <span className="vsl-field__required" aria-hidden>
    {' '}
    *
  </span>
)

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
        <label className="vsl-field__label" id={`${id}-label`} htmlFor={id}>
          {label}
          {required && REQUIRED}
        </label>
      )}
      <FieldContext.Provider value={{ id, describedBy: described, required: !!required, invalid: !!error }}>
        {children}
      </FieldContext.Provider>
      <FieldNote id={descId} error={error} meta={meta} helper={helper} />
    </div>
  )
}

/** What a control that is no text field takes from a FieldFrame. */
export interface ControlFrameProps {
  /** Text above the control, which also names it. */
  label?: ReactNode
  /** Red message below the control: replaces the helper. */
  error?: ReactNode
  /** Grey hint below the control. */
  helper?: ReactNode
  /** Adds a red `*` after the label; an empty one stops the submission of its form. */
  required?: boolean
}

type Attributes = HTMLAttributes<HTMLElement>
interface ControlRoot {
  className: string
  style: CSSProperties | undefined
  /** The caller's attributes, for the control's own root. */
  rest: Record<string, unknown> & Pick<Attributes, 'onClick' | 'onKeyDown'>
  /** Names and describes the control: for the element with its role. */
  a11y: Pick<Attributes, 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
}

/**
 * Draws a control in the frame of a field when its `props` have a `label`, `error` or `helper`, given a value or not:
 * an error that comes and goes doesn't rebuild the control around the focus. `className`, `style`, layout props and
 * `ref` belong to whatever is outermost, everything else to the control.
 */
export function ControlFrame<P extends StyleProps & ControlFrameProps & { ref?: Ref<HTMLDivElement> }>({
  name,
  vars,
  props,
  inline,
  children,
}: {
  /** The control's root class. */
  name: string
  vars?: CSSVars
  props: P
  /** The control is as wide as its content. */
  inline?: boolean
  children: (root: ControlRoot) => ReactNode
}) {
  const id = useId()
  const { label, error, helper, required, ...own } = props
  const framed = 'label' in props || 'error' in props || 'helper' in props
  const { className, style, rest } = rootProps(framed ? 'vsl-field' : name, own, framed ? undefined : vars)
  const {
    ref,
    'aria-label': ariaLabel,
    'aria-labelledby': labelledby,
    'aria-describedby': describedby,
    ...others
  } = rest as Attributes & { ref?: Ref<HTMLDivElement> }
  const a11y = {
    'aria-label': ariaLabel,
    'aria-labelledby': labelledby ?? (label != null && !ariaLabel ? `${id}-label` : undefined),
    'aria-describedby': [describedby, (error || helper) && `${id}-desc`].filter(Boolean).join(' ') || undefined,
  }
  if (!framed) return children({ className, style, rest: { ...others, ref }, a11y })
  return (
    <div ref={ref} className={className} style={style} data-inline={inline || undefined}>
      {label != null && (
        <span className="vsl-field__label" id={`${id}-label`}>
          {label}
          {required && REQUIRED}
        </span>
      )}
      {children({ className: name, style: vars, rest: others, a11y })}
      <FieldNote id={`${id}-desc`} error={error} helper={helper} />
    </div>
  )
}
