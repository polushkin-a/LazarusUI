'use client'
// ToastRegion: draws the toasts of a `createToaster()` queue in a corner of the window. Put it once near the root of
// the app, and call `toaster.show(…)` from anywhere. Each message is also written into a live region that is on the
// page from the start, so screen readers announce it whatever they do with regions that arrive already filled.
// While a Dialog or a Drawer is open the toasts stand in it: the browser puts everything outside a modal out of reach.
// F8 moves focus to the toasts, however far down the page they are, and back.
// Parts: .vsl-toast-region[data-placement] · __slot[data-leaving] · __clip. Tokens: --vsl-toast-region-inset 16 ·
// --vsl-toast-region-gap 10 · --vsl-z-toast 1300.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { IconSource } from '../Icon'
import type { LabelsOf, Toaster, ToastItem } from '@unspoken/vessel-ui-core'
import { type HTMLAttributes, type Ref, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useIsoLayoutEffect } from '../a11y'
import { topModal, watchModals } from '../overlay'
import { type CSSVars, type NativeProps, rootProps, type Size, type StyleProps, toCss, useMergedRef } from '../system'
import { Toast } from './toast'
import './toastregion.css'

export type ToastPlacement = 'top-start' | 'top' | 'top-end' | 'bottom-start' | 'bottom' | 'bottom-end'

export interface ToastRegionProps extends StyleProps, NativeProps<HTMLAttributes<HTMLElement>, 'children' | 'popover'> {
  /** The queue it draws, made once with `createToaster()`. */
  toaster: Toaster
  /** Where in the window. Default `bottom-end`. */
  placement?: ToastPlacement
  /** Distance to the edges of the window (px or CSS). Default 16. */
  inset?: Size
  /** Names the region. Default: `labels.name`. */
  'aria-label'?: string
  /** `name` names the region, `close` each toast's ✕. */
  labels?: LabelsOf<'toastRegion'> & LabelsOf<'toast'>
  /** The key that moves focus to the toasts, and back; `null` for none. Default `F8`. */
  hotkey?: string | null
  ref?: Ref<HTMLElement>
}

const urgent = (t: ToastItem) => t.tone === 'crit' || t.tone === 'warn'
const NONE: readonly ToastItem[] = []

/** A message in a live region: read when it arrives, then taken out, so it isn't met a second time while browsing. */
function Announced({ text }: { text: string }) {
  const [said, setSaid] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setSaid(true), 1000)
    return () => clearTimeout(id)
  }, [])
  return said ? null : <div>{text}</div>
}

/** Shows the region over whatever is in the top layer now. */
const raise = (region: HTMLElement | null) => {
  try {
    region?.hidePopover?.()
  } catch {
    // not showing
  }
  try {
    region?.showPopover?.()
  } catch {
    // nowhere to show it
  }
}

/** Moves `host` into `to`. A move starts CSS animations over: they go on from where they were instead. */
const reseat = (host: HTMLElement, to: Element, region: HTMLElement | null) => {
  const running = () => (host.getAnimations?.({ subtree: true }) ?? []) as CSSAnimation[]
  const key = (a: CSSAnimation) => (a.effect as KeyframeEffect | null)?.target ?? null
  const were = running().map((a) => [key(a), a.animationName, a.currentTime] as const)
  to.append(host)
  raise(region)
  for (const a of running()) {
    const was = were.find(([el, name]) => el === key(a) && name === a.animationName)
    if (was) a.currentTime = was[2]
    else a.finish()
  }
}

export function ToastRegion({
  toaster,
  placement = 'bottom-end',
  inset,
  labels: own,
  hotkey = 'F8',
  ref,
  ...props
}: ToastRegionProps) {
  const labels = useLabels('toastRegion', own)
  const toasts = useSyncExternalStore(toaster.subscribe, toaster.get, () => NONE)
  const region = useRef<HTMLElement>(null)
  const root = useMergedRef(region, ref)
  /** Focus inside the region, and where it was before it came in. */
  const inside = useRef<Element | null>(null)
  const before = useRef<HTMLElement | null>(null)
  const some = toasts.length > 0
  // The toasts are drawn into an element of their own, which moves between this place and the topmost dialog.
  const place = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  useIsoLayoutEffect(() => {
    const el = document.createElement('div')
    el.style.display = 'contents'
    const seat = () => {
      const to = topModal() ?? place.current
      if (!to || el.parentNode === to) return
      if (region.current?.childElementCount) reseat(el, to, region.current)
      else to.append(el)
    }
    seat()
    setHost(el)
    const stop = watchModals(seat)
    return () => {
      stop()
      el.remove()
    }
  }, [])

  useIsoLayoutEffect(() => {
    const el = region.current
    if (!some || !el) return
    try {
      el.showPopover?.()
    } catch {
      // already showing
    }
    return () => {
      try {
        el.hidePopover?.()
      } catch {
        // already hidden
      }
    }
  }, [some, host])

  const leave = () => {
    inside.current = null
    if (before.current?.isConnected) before.current.focus()
    else if (region.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
  }
  // The toast that had focus is gone: go on to another one, or back to where focus came from, unless it has moved
  // elsewhere while the toast was on its way out.
  useIsoLayoutEffect(() => {
    if (!inside.current || (some && inside.current.isConnected)) return
    const now = document.activeElement
    if (now && now !== document.body && !region.current?.contains(now)) {
      inside.current = null
      return
    }
    const next = region.current?.querySelector<HTMLElement>('.vsl-toast-region__slot:not([data-leaving]) button')
    if (next) next.focus()
    else leave()
  }, [toasts, some])

  useEffect(() => {
    if (!hotkey || !some) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== hotkey || e.defaultPrevented) return
      e.preventDefault()
      if (region.current?.contains(document.activeElement)) leave()
      else region.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [hotkey, some])

  const say = (list: readonly ToastItem[]) =>
    list.map((t) => <Announced key={`${t.id}-${t.version}`} text={[t.title, t.text].filter(Boolean).join('. ')} />)
  const { className, style, rest } = rootProps(
    'vsl-toast-region',
    props,
    inset === undefined ? undefined : ({ '--vsl-toast-region-inset': toCss(inset) } as CSSVars),
  )
  const drawn = (
    <>
      <div className="vsl-visually-hidden" aria-live="polite">
        {say(toasts.filter((t) => !urgent(t)))}
      </div>
      <div className="vsl-visually-hidden" aria-live="assertive">
        {say(toasts.filter(urgent))}
      </div>
      <section
        aria-label={labels.name}
        {...rest}
        ref={root}
        tabIndex={-1}
        popover="manual"
        data-placement={placement}
        className={className}
        style={style}
        onFocus={(e) => {
          rest.onFocus?.(e)
          if (!inside.current) before.current = e.relatedTarget as HTMLElement | null
          inside.current = e.target
        }}
        onBlur={(e) => {
          rest.onBlur?.(e)
          const to = e.relatedTarget as Node | null
          if (to && !e.currentTarget.contains(to)) inside.current = null
        }}
      >
        {toasts.map((t) => (
          <div key={t.id} className="vsl-toast-region__slot" data-leaving={t.leaving || undefined} inert={t.leaving}>
            <div className="vsl-toast-region__clip">
              <Toast
                // A replaced toast starts its countdown over.
                key={t.version}
                role="group"
                aria-label={t.title}
                tone={t.tone}
                title={t.title}
                text={t.text}
                icon={t.icon as IconSource | undefined}
                auto={t.duration !== null && !t.leaving}
                duration={t.duration ?? undefined}
                hideProgress={t.duration === null}
                action={
                  t.action && {
                    label: t.action.label,
                    onClick: () => {
                      // Closed first: the action may show the next toast under the same id ("Retry" → "Sending…").
                      toaster.close(t.id)
                      t.action?.onClick()
                    },
                  }
                }
                onClose={() => toaster.close(t.id)}
                labels={own}
              />
            </div>
          </div>
        ))}
      </section>
    </>
  )
  return (
    <div ref={place} style={{ display: 'contents' }}>
      {host && createPortal(drawn, host)}
    </div>
  )
}
