// Entry: routes `#/`, `#/docs/<guide>` and `#/components/<slug>`. The guides are the repository's docs/*.md,
// imported raw — one source for GitHub readers and the site.
import { LazarusGlobalStyle } from '@lazarus-ui/web'
import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { createGlobalStyle } from 'styled-components'
import customization from '../../../docs/customization.md?raw'
import gettingStarted from '../../../docs/getting-started.md?raw'
import theming from '../../../docs/theming.md?raw'
import { pageBySlug } from './content'
import { ComponentPage } from './pages/ComponentPage'
import { GuidePage } from './pages/GuidePage'
import { Landing } from './pages/Landing'
import { useRoute } from './router'
import { DocsLayout, Footer, GUIDES, TopBar } from './Shell'
import { SiteProvider } from './site'

const GUIDE_MD: Record<string, string> = {
  'getting-started': gettingStarted,
  customization,
  theming,
}

const Base = createGlobalStyle`
  html { background: var(--bg); color: var(--on); color-scheme: dark light; scroll-behavior: smooth; }
  body { margin: 0; font-family: var(--font-ui); -webkit-font-smoothing: antialiased; }
  * { box-sizing: border-box; }
  ::selection { background: color-mix(in srgb, var(--primary) 35%, transparent); }
`

function NotFound() {
  return (
    <div style={{ padding: 48 }}>
      <h1>Not found</h1>
      <a href="#/" style={{ color: 'var(--primary)' }}>
        Back home
      </a>
    </div>
  )
}

function App() {
  const route = useRoute()
  const [path] = route.split('#')
  useEffect(() => {
    const title = path.startsWith('/components/')
      ? pageBySlug(path.slice(12))?.title
      : GUIDES.find((g) => `/docs/${g.slug}` === path)?.title
    document.title = title ? `${title} · Lazarus UI` : 'Lazarus UI — one design, two renderers'
  }, [path])

  if (path === '/' || path === '') {
    return (
      <>
        <TopBar route={path} />
        <main>
          <Landing />
        </main>
        <Footer />
      </>
    )
  }
  if (path.startsWith('/docs/')) {
    const md = GUIDE_MD[path.slice(6)]
    return <DocsLayout route={path}>{md ? <GuidePage source={md} /> : <NotFound />}</DocsLayout>
  }
  if (path.startsWith('/components/')) {
    const page = pageBySlug(path.slice(12))
    return <DocsLayout route={path}>{page ? <ComponentPage key={page.slug} page={page} /> : <NotFound />}</DocsLayout>
  }
  return (
    <main>
      <NotFound />
    </main>
  )
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <LazarusGlobalStyle />
    <Base />
    <SiteProvider>
      <App />
    </SiteProvider>
  </StrictMode>,
)
