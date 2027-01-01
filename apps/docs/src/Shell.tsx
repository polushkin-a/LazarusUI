// The site chrome: a sticky top bar (logo, sections, palette picker, scheme toggle, repository link) and, on the
// docs pages, a sidebar with the guides and every component grouped like MUI's.
import { Icon, IconButton, PALETTE_LIST, type Palette, Row, Text } from '@unspoken/vessel-ui'
import { type MouseEvent, type ReactNode, useEffect, useState } from 'react'
import { el } from './el'
import { GROUPS, PAGES } from './content'
import { href } from './router'
import { useSite } from './site'

const REPO_URL = 'https://github.com/polushkin-a/LazarusUI'

export const GUIDES: { slug: string; title: string }[] = [
  { slug: 'getting-started', title: 'Getting started' },
  { slug: 'props', title: 'Props, texts and links' },
  { slug: 'customization', title: 'Customization' },
  { slug: 'theming', title: 'Theming' },
  { slug: 'grid', title: 'The grid' },
  { slug: 'native', title: 'React Native' },
]

const Bar = el('header', 'site-bar')
const Logo = el('a', 'site-logo')
const Nav = el('nav', 'site-nav')
const NavLink = el('a', 'site-nav-link')
const PaletteSelect = el('select', 'site-palette-select')
const Layout = el('div', 'site-layout')
const Side = el('nav', 'site-side')
const SideHead = el('div', 'site-side-head')
const SideLink = el('a', 'site-side-link')
const Main = el('main', 'site-main')
const Menu = el('div', 'site-menu')

function TopBar({ route, menuOpen, onMenu }: { route: string; menuOpen: boolean; onMenu: () => void }) {
  const { palette, setPalette, scheme, setScheme } = useSite()
  return (
    <Bar>
      <Menu>
        <IconButton
          icon={menuOpen ? 'close' : 'menu'}
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={onMenu}
        />
      </Menu>
      <Logo href={href('/')} aria-label="VesselUI home">
        <i>
          <Icon name="apps" size={18} />
        </i>
        <span>VesselUI</span>
      </Logo>
      <Nav aria-label="Site">
        <NavLink href={href('/docs/getting-started')} aria-current={route.startsWith('/docs') || undefined}>
          Docs
        </NavLink>
        <NavLink href={href('/components/button')} aria-current={route.startsWith('/components') || undefined}>
          Components
        </NavLink>
        <NavLink
          href={href('/#playground')}
          // Already there, the hash doesn't change: scroll by hand (a change scrolls through useAnchorScroll).
          onClick={() => {
            if (location.hash === href('/#playground')) document.getElementById('playground')?.scrollIntoView()
          }}
        >
          Playground
        </NavLink>
        {/* The demo app, published next to the site by `npm run pages:build` (not served by `npm run docs`). */}
        <NavLink href="demo/">Demo</NavLink>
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
          render={<a href={REPO_URL} target="_blank" rel="noopener" />}
        />
      </Row>
    </Bar>
  )
}

/** Every page of the site. On a narrow screen it covers the page, once `open`. */
function SideNav({ route, open, onPick }: { route: string; open: boolean; onPick: () => void }) {
  return (
    <Side
      data-open={open || undefined}
      aria-label="Documentation"
      // The page it covers may be the one that is picked: then no route changes, and it closes all the same.
      onClick={(e: MouseEvent) => (e.target as Element).closest('a') && onPick()}
    >
      <SideHead style={{ marginTop: 0 }}>Guides</SideHead>
      {GUIDES.map((g) => (
        <SideLink
          key={g.slug}
          href={href(`/docs/${g.slug}`)}
          aria-current={route === `/docs/${g.slug}` ? 'page' : undefined}
        >
          {g.title}
        </SideLink>
      ))}
      <SideLink href="demo/">Demo app</SideLink>
      {GROUPS.map((group) => {
        const pages = PAGES.filter((p) => p.group === group)
        if (!pages.length) return null
        return (
          <div key={group}>
            <SideHead>{group}</SideHead>
            {pages.map((p) => (
              <SideLink
                key={p.slug}
                href={href(`/components/${p.slug}`)}
                aria-current={route === `/components/${p.slug}` ? 'page' : undefined}
              >
                {p.title}
              </SideLink>
            ))}
          </div>
        )
      })}
    </Side>
  )
}

function useMenu(route: string) {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [route])
  return { open, toggle: () => setOpen((o) => !o), close: () => setOpen(false) }
}

/** The top bar of the landing page, with the same menu as the docs on a narrow screen. */
export function LandingBar({ route }: { route: string }) {
  const { open, toggle, close } = useMenu(route)
  return (
    <>
      <TopBar route={route} menuOpen={open} onMenu={toggle} />
      {open && (
        <Menu>
          <SideNav route={route} open onPick={close} />
        </Menu>
      )}
    </>
  )
}

export function DocsLayout({ route, children }: { route: string; children: ReactNode }) {
  const { open, toggle, close } = useMenu(route)
  return (
    <>
      <TopBar route={route} menuOpen={open} onMenu={toggle} />
      <Layout>
        <SideNav route={route} open={open} onPick={close} />
        <Main>{children}</Main>
      </Layout>
    </>
  )
}

export function Footer() {
  return (
    <footer style={{ padding: '40px 24px 56px', textAlign: 'center' }}>
      <Text variant="caption" color="muted">
        VesselUI · React 19 · DOM + Native ·{' '}
        <a href={REPO_URL} style={{ color: 'var(--vsl-primary)' }}>
          GitHub
        </a>{' '}
        ·{' '}
        <a href="demo/" style={{ color: 'var(--vsl-primary)' }}>
          Demo app
        </a>{' '}
        · Released under the{' '}
        <a href={`${REPO_URL}/blob/main/LICENSE`} style={{ color: 'var(--vsl-primary)' }}>
          MIT License
        </a>
      </Text>
    </footer>
  )
}
