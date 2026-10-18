// Web build: the real React DOM renderers (@lazarus-ui/web). The native build resolves ./index.tsx instead,
// which stubs every export — a phone has no DOM.
import type { ReactNode } from 'react'
import type { Theme } from '@lazarus-ui/native'
import { ICON_PATHS, Icon, LazarusGlobalStyle, ThemeScope, themeCssVars } from '@lazarus-ui/web'
import { S1 } from './controls/s1.web'
import { S2 } from './controls/s2.web'
import { S3 } from './controls/s3.web'
import { S4 } from './controls/s4.web'
import { S5 } from './controls/s5.web'
import { S6 } from './controls/s6.web'

export { StatesDom } from './StatesDom.web'
export { GridDom } from './GridDom.web'

export const DOM_AVAILABLE = true

/** A DOM subtree scoped to `theme` (its CSS vars), with the library's global CSS mounted once. */
export function DomScope({ t, children }: { t: Theme; children: ReactNode }) {
  return (
    <ThemeScope theme={t} style={{ background: 'transparent', fontFamily: 'var(--font-ui)' }}>
      <LazarusGlobalStyle />
      {children}
    </ThemeScope>
  )
}

/** Every control, section by section (canon "Components" reference). */
export function ControlsDom() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <S1 />
      <S2 />
      <S3 />
      <S4 />
      <S5 />
      <S6 />
    </div>
  )
}

/** The whole icon set as DOM <svg>s. */
export function IconsDom() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {Object.keys(ICON_PATHS).map((n) => (
        <div
          key={n}
          title={n}
          style={{
            width: 96,
            height: 72,
            borderRadius: 14,
            background: 'var(--s1)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Icon name={n} size={24} color="var(--on)" />
          <span
            style={{
              font: '400 9.5px var(--font-mono)',
              color: 'var(--on-var)',
              maxWidth: 88,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {n}
          </span>
        </div>
      ))}
    </div>
  )
}

/** The theme's tokens as CSS custom properties — what DOM components read. */
export function TokensDom({ t }: { t: Theme }) {
  const vars = Object.entries(themeCssVars(t)).filter(([, v]) => v.startsWith('#') || v.startsWith('rgb'))
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
      {vars.map(([k]) => (
        <div
          key={k}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 8,
            borderRadius: 12,
            background: 'var(--s1)',
          }}
        >
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: `var(${k})`,
              boxShadow: 'inset 0 0 0 1px var(--outline)',
            }}
          />
          <span style={{ font: '500 12px var(--font-mono)', color: 'var(--on)' }}>{k}</span>
        </div>
      ))}
    </div>
  )
}
