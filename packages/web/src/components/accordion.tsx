'use client'
// Accordion: rows that open to show their content — one at a time, or several with `multiple`.
// APG accordion: each header is a <button aria-expanded> inside a heading and controls its panel. A closed panel
// stays mounted (a form in it keeps its values) but is `inert`: no focus, not read.
// Parts: .vsl-accordion · __item[data-open][data-disabled] · __heading · __trigger · __icon · __title · __sub ·
// __chevron · __panel · __content. Tokens: --vsl-accordion-gap 8 · --vsl-accordion-radius 18 · --vsl-accordion-bg ·
// --vsl-accordion-bg-hover · --vsl-accordion-title-font-size 14 · --vsl-accordion-font-size 13.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { type HTMLAttributes, type ReactNode, type Ref, useId } from 'react'
import { panelId, tabId } from '../a11y'
import { Icon, type IconSource } from '../Icon'
import { cx, type NativeProps, rootProps, type StyleProps, shows } from '../system'
import type { HeadingLevel } from './card'
import './accordion.css'

export interface AccordionItem {
  value: string
  title: ReactNode
  sub?: ReactNode
  icon?: IconSource
  content: ReactNode
  disabled?: boolean
}
export interface AccordionProps
  extends StyleProps,
    NativeProps<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  items: AccordionItem[]
  /** Values of the open items; leave out for an uncontrolled accordion. */
  value?: string[]
  /** The open items at the start (uncontrolled). */
  defaultValue?: string[]
  onChange?: (open: string[]) => void
  /** Let several items stay open. By default opening one closes the other. */
  multiple?: boolean
  /** Level of the item headings, to fit the page's outline. Default 3. */
  headingLevel?: HeadingLevel
  ref?: Ref<HTMLDivElement>
}
export function Accordion({
  items,
  value,
  defaultValue = [],
  onChange,
  multiple,
  headingLevel = 3,
  ...props
}: AccordionProps) {
  const [open, setOpen] = useControlled(value, defaultValue, onChange)
  const { className, style, rest } = rootProps('vsl-accordion', props)
  const base = useId()
  const Heading = `h${headingLevel}` as const
  const toggle = (v: string) => {
    if (open.includes(v)) setOpen(open.filter((o) => o !== v))
    else setOpen(multiple ? [...open, v] : [v])
  }
  return (
    <div {...rest} className={className} style={style}>
      {items.map((it) => {
        const on = open.includes(it.value)
        const head = tabId(base, it.value)
        const panel = panelId(base, it.value)
        return (
          <div
            key={it.value}
            className="vsl-accordion__item"
            data-open={on || undefined}
            data-disabled={it.disabled || undefined}
          >
            <Heading className="vsl-accordion__heading">
              <button
                type="button"
                id={head}
                className={cx('vsl-accordion__trigger', 'vsl-unbutton')}
                aria-expanded={on}
                aria-controls={panel}
                disabled={it.disabled}
                onClick={() => toggle(it.value)}
              >
                {it.icon && <Icon className="vsl-accordion__icon" name={it.icon} />}
                <span className="vsl-accordion__meta">
                  <span className="vsl-accordion__title">{it.title}</span>
                  {shows(it.sub) && <span className="vsl-accordion__sub">{it.sub}</span>}
                </span>
                <Icon className="vsl-accordion__chevron" name="expand_more" />
              </button>
            </Heading>
            <div
              id={panel}
              className="vsl-accordion__panel"
              // More than six regions would crowd the page's list of landmarks (APG).
              {...(items.length <= 6 && { role: 'region', 'aria-labelledby': head })}
              inert={!on}
            >
              <div className="vsl-accordion__clip">
                <div className="vsl-accordion__content">{it.content}</div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
