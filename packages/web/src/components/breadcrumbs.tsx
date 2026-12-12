// v2 Breadcrumbs (canon: Ref - Components §15): a 32 back square (dim at the root), muted crumbs, the current one bold,
// a collapsed middle "…", crumb hover → --primary underline, and an "open next ›" affordance.
// Tokens: --lz-crumb-font-size 14.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, sc, type StyleProps } from '../system'

// ── Breadcrumbs (§15): a 32 back square (dim at the root), muted crumbs, the current one bold, a collapsed
// middle "…", crumb hover → --primary underline, and an "open next ›" affordance. ──
const CrumbBar = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: ${sc(6)};
  font-family: var(--font-ui);
  font-size: ${ftok('crumb-font-size', 14)};
`
const BackBtn = styled.button<{ $dim: boolean }>`
  width: ${sc(32)};
  height: ${sc(32)};
  flex: none;
  border: none;
  border-radius: 50%;
  background: var(--s2);
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: ${(p) => (p.$dim ? 'default' : 'pointer')};
  opacity: ${(p) => (p.$dim ? 0.4 : 1)};
  &:hover {
    color: ${(p) => (p.$dim ? 'var(--on-var)' : 'var(--on)')};
  }
`
const Crumb = styled.button<{ $cur: boolean }>`
  border: none;
  background: none;
  padding: 0;
  font: inherit;
  color: ${(p) => (p.$cur ? 'var(--on)' : 'var(--on-var)')};
  font-weight: ${(p) => (p.$cur ? 700 : 500)};
  cursor: ${(p) => (p.$cur ? 'default' : 'pointer')};
  white-space: nowrap;
  &:hover {
    color: ${(p) => (p.$cur ? 'var(--on)' : 'var(--primary)')};
    text-decoration: ${(p) => (p.$cur ? 'none' : 'underline')};
    text-underline-offset: ${sc(3)};
  }
`
const Sep = styled.span`
  color: var(--on-var);
  opacity: 0.6;
`
const OpenNext = styled.button`
  border: none;
  background: none;
  padding: 0;
  font-family: inherit;
  margin-left: ${sc(8)};
  font-size: ${ftok('helper-font-size', 12)};
  font-weight: 700;
  color: var(--primary);
  cursor: pointer;
`
export interface BreadcrumbsProps extends StyleProps, NativeProps<HTMLAttributes<HTMLElement>> {
  /** The trail, root first. */
  path: string[]
  /** A crumb was clicked (its index). */
  onNavigate?: (i: number) => void
  onBack?: () => void
  /** Dim the back square at the root. */
  canBack?: boolean
  /** Hide the back square. */
  hideBack?: boolean
  /** Collapse the middle to "…" when longer than 3. */
  collapse?: boolean
  /** Adds an "open next ›" affordance. */
  onDeeper?: () => void
  /** Separator between crumbs (default `/`). */
  separator?: ReactNode
  /** Texts (i18n). */
  labels?: { back?: string; deeper?: string }
  ref?: Ref<HTMLElement>
}
export function Breadcrumbs({
  path,
  onNavigate,
  onBack,
  canBack = true,
  hideBack,
  collapse,
  onDeeper,
  separator = '/',
  labels = {},
  ...props
}: BreadcrumbsProps) {
  // Collapse the middle to "…" when the trail is long.
  const parts: { label: string; i: number; ellipsis?: boolean }[] =
    collapse && path.length > 3
      ? [
          { label: path[0], i: 0 },
          { label: '…', i: -1, ellipsis: true },
          { label: path[path.length - 1], i: path.length - 1 },
        ]
      : path.map((label, i) => ({ label, i }))
  const { className, style, rest } = rootProps('lz-Breadcrumbs', props)
  const back = labels.back ?? 'Back'
  return (
    <CrumbBar as="nav" aria-label="Breadcrumb" {...(rest as object)} className={className} style={style}>
      {!hideBack && (
        <BackBtn type="button" $dim={!canBack} onClick={canBack ? onBack : undefined} title={back} aria-label={back}>
          <Icon name="chevron_left" size={sc(20)} color="currentColor" />
        </BackBtn>
      )}
      {parts.map((p, k) => {
        const cur = p.i === path.length - 1
        return (
          <span key={`${p.label}-${k}`} style={{ display: 'flex', alignItems: 'center', gap: sc(6) }}>
            {k > 0 && <Sep aria-hidden>{separator}</Sep>}
            <Crumb
              type="button"
              aria-current={cur ? 'page' : undefined}
              $cur={cur}
              onClick={() => !cur && !p.ellipsis && onNavigate?.(p.i)}
            >
              {p.label}
            </Crumb>
          </span>
        )
      })}
      {onDeeper && (
        <OpenNext type="button" onClick={onDeeper}>
          {labels.deeper ?? 'open next ›'}
        </OpenNext>
      )}
    </CrumbBar>
  )
}
