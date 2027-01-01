// Web build: the real React DOM renderers (@unspoken/vessel-ui). The native build resolves ./index.tsx instead,
// which stubs every export — a phone has no DOM.
import '@unspoken/vessel-ui/all-icons'
import type { ReactNode } from 'react'
import type { Theme } from '@unspoken/vessel-ui-native'
import { ICON_PATHS, Icon, VesselGlobalStyle, ThemeScope, themeCssVars } from '@unspoken/vessel-ui'

export { StatesDom } from './StatesDom.web'
export { GridDom } from './GridDom.web'
export { DOM_SPECS } from './parity.web'

export const DOM_AVAILABLE = true

/** A DOM subtree scoped to `theme` (its CSS vars), with the library's global CSS mounted once. */
export function DomScope({ t, children }: { t: Theme; children: ReactNode }) {
  return (
    <ThemeScope theme={t} style={{ background: 'transparent', fontFamily: 'var(--vsl-font-ui)' }}>
      <VesselGlobalStyle fonts />
      {children}
    </ThemeScope>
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
            background: 'var(--vsl-s1)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Icon name={n} size={24} color="var(--vsl-on)" />
          <span
            style={{
              font: '400 9.5px var(--vsl-font-mono)',
              color: 'var(--vsl-on-var)',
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
            background: 'var(--vsl-s1)',
          }}
        >
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: `var(${k})`,
              boxShadow: 'inset 0 0 0 1px var(--vsl-outline)',
            }}
          />
          <span style={{ font: '500 12px var(--vsl-font-mono)', color: 'var(--vsl-on)' }}>{k}</span>
        </div>
      ))}
    </div>
  )
}
