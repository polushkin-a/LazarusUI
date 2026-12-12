// The site chrome: a sticky top bar (logo, sections, palette picker, scheme toggle, repository link) and, on the
// docs pages, a sidebar with the guides and every component grouped like MUI's.
import { Icon, IconButton, PALETTE_LIST, type Palette, Row, Text } from '@lazarus-ui/web'
import { type ReactNode, useEffect, useState } from 'react'
import styled from 'styled-components'
import { GROUPS, PAGES } from './content'
import { href } from './router'
import { useSite } from './site'

export const REPO_URL = 'https://github.com/polushkin-a/LazarusUI'

export const GUIDES: { slug: string; title: string }[] = [
  { slug: 'getting-started', title: 'Getting started' },
  { slug: 'customization', title: 'Customization' },
  { slug: 'theming', title: 'Theming' },
]

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 50;
  height: 64px;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 20px;
  background: color-mix(in srgb, var(--bg) 78%, transparent);
  @media (max-width: 720px) {
    gap: 8px;
    padding: 0 12px;
  }
  backdrop-filter: blur(16px) saturate(1.4);
  box-shadow: 0 1px 0 color-mix(in srgb, var(--outline) 60%, transparent);
`
const Logo = styled.a`
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--on);
  font: 800 17px var(--font-ui);
  letter-spacing: -0.02em;
  & i {
    width: 30px;
    height: 30px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    background: linear-gradient(135deg, var(--primary), var(--tertiary));
    color: var(--on-primary);
    font-style: normal;
  }
  @media (max-width: 420px) {
    & span {
      display: none;
    }
  }
`
const Nav = styled.nav`
  display: flex;
  gap: 4px;
  margin-left: 12px;
  @media (max-width: 720px) {
    display: none;
  }
`
const NavLink = styled.a<{ $on?: boolean }>`
  padding: 8px 12px;
  border-radius: 999px;
  text-decoration: none;
  font: 600 14px var(--font-ui);
  color: ${(p) => (p.$on ? 'var(--on)' : 'var(--on-var)')};
  background: ${(p) => (p.$on ? 'var(--s2)' : 'transparent')};
  &:hover {
    color: var(--on);
  }
`
const PaletteSelect = styled.select`
  height: 36px;
  padding: 0 10px;
  border-radius: 12px;
  border: none;
  background: var(--s2);
  color: var(--on);
  font: 600 13px var(--font-ui);
  cursor: pointer;
  min-width: 0;
  max-width: 160px;
  @media (max-width: 480px) {
    max-width: 112px;
  }
`
const Layout = styled.div`
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  max-width: 1440px;
  margin: 0 auto;
  @media (max-width: 960px) {
    grid-template-columns: minmax(0, 1fr);
  }
`
const Side = styled.nav<{ $open: boolean }>`
  position: sticky;
  top: 64px;
  height: calc(100vh - 64px);
  overflow-y: auto;
  padding: 24px 12px 48px 20px;
  @media (max-width: 960px) {
    display: ${(p) => (p.$open ? 'block' : 'none')};
    position: fixed;
    inset: 64px 0 0;
    z-index: 40;
    background: var(--bg);
  }
`
const SideHead = styled.div`
  font: 700 10.5px var(--font-ui);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--on-var);
  margin: 22px 12px 8px;
`
const SideLink = styled.a<{ $on: boolean }>`
  display: block;
  padding: 7px 12px;
  border-radius: 10px;
  text-decoration: none;
  font: ${(p) => (p.$on ? 700 : 500)} 14px var(--font-ui);
  color: ${(p) => (p.$on ? 'var(--primary)' : 'var(--on-var)')};
  background: ${(p) => (p.$on ? 'color-mix(in srgb, var(--primary) 12%, transparent)' : 'transparent')};
  &:hover {
    color: var(--on);
    background: var(--s1);
  }
`
const Main = styled.main`
  min-width: 0;
  padding: 40px clamp(20px, 4vw, 56px) 96px;
`
const Menu = styled.div`
  display: none;
  @media (max-width: 960px) {
    display: block;
  }
`

export function TopBar({ route, onMenu }: { route: string; onMenu?: () => void }) {
  const { palette, setPalette, scheme, setScheme } = useSite()
  return (
    <Bar>
      {onMenu && (
        <Menu>
          <IconButton icon="apps" aria-label="Open navigation" onClick={onMenu} />
        </Menu>
      )}
      <Logo href={href('/')} aria-label="Lazarus UI home">
        <i>
          <Icon name="apps" size={18} />
        </i>
        <span>Lazarus UI</span>
      </Logo>
      <Nav aria-label="Site">
        <NavLink href={href('/docs/getting-started')} $on={route.startsWith('/docs')}>
          Docs
        </NavLink>
        <NavLink href={href('/components/button')} $on={route.startsWith('/components')}>
          Components
        </NavLink>
        <NavLink
          href={href('/#playground')}
          onClick={() => setTimeout(() => document.getElementById('playground')?.scrollIntoView(), 50)}
        >
          Playground
        </NavLink>
      </Nav>
      <Row gap={8} margin="0 0 0 auto" style={{ minWidth: 0 }}>
        <PaletteSelect aria-label="Palette" value={palette} onChange={(e) => setPalette(e.target.value as Palette)}>
          {PALETTE_LIST.map((p) => (
            <option key={p.name} value={p.name}>
              {p.label}
            </option>
          ))}
        </PaletteSelect>
        <IconButton
          icon={scheme === 'dark' ? 'light_mode' : 'dark_mode'}
          aria-label={scheme === 'dark' ? 'Light mode' : 'Dark mode'}
          onClick={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}
        />
        <IconButton
          icon="code"
          aria-label="Source on GitHub"
          onClick={() => window.open(REPO_URL, '_blank', 'noopener')}
        />
      </Row>
    </Bar>
  )
}

export function DocsLayout({ route, children }: { route: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [route])
  return (
    <>
      <TopBar route={route} onMenu={() => setOpen((o) => !o)} />
      <Layout>
        <Side $open={open} aria-label="Documentation">
          <SideHead style={{ marginTop: 0 }}>Guides</SideHead>
          {GUIDES.map((g) => (
            <SideLink key={g.slug} href={href(`/docs/${g.slug}`)} $on={route === `/docs/${g.slug}`}>
              {g.title}
            </SideLink>
          ))}
          {GROUPS.map((group) => {
            const pages = PAGES.filter((p) => p.group === group)
            if (!pages.length) return null
            return (
              <div key={group}>
                <SideHead>{group}</SideHead>
                {pages.map((p) => (
                  <SideLink key={p.slug} href={href(`/components/${p.slug}`)} $on={route === `/components/${p.slug}`}>
                    {p.title}
                  </SideLink>
                ))}
              </div>
            )
          })}
        </Side>
        <Main>{children}</Main>
      </Layout>
    </>
  )
}

export function Footer() {
  return (
    <footer style={{ padding: '40px 24px 56px', textAlign: 'center' }}>
      <Text variant="caption" tone="muted">
        Lazarus UI · React 19 · DOM + Native ·{' '}
        <a href={REPO_URL} style={{ color: 'var(--primary)' }}>
          GitHub
        </a>{' '}
        · Released under the{' '}
        <a href={`${REPO_URL}/blob/main/LICENSE`} style={{ color: 'var(--primary)' }}>
          MIT License
        </a>
      </Text>
    </footer>
  )
}
