// Entry: routes `#/`, `#/docs/<guide>` and `#/components/<slug>`. The guides are the repository's docs/*.md,
// imported raw — one source for GitHub readers and the site.
import { VesselGlobalStyle } from '@unspoken/vessel-ui'
import '@unspoken/vessel-ui/all-icons'
import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import customization from '../../../docs/customization.md?raw'
import gettingStarted from '../../../docs/getting-started.md?raw'
import grid from '../../../docs/grid.md?raw'
import native from '../../../docs/native.md?raw'
import props from '../../../docs/props.md?raw'
import theming from '../../../docs/theming.md?raw'
import { pageBySlug } from './content'
import { ComponentPage } from './pages/ComponentPage'
import { GuidePage } from './pages/GuidePage'
import { Landing } from './pages/Landing'
import { useAnchorScroll, useRoute } from './router'
import { DocsLayout, Footer, GUIDES, LandingBar } from './Shell'
import { SiteProvider } from './site'
import './site.css'

const GUIDE_MD: Record<string, string> = {
  'getting-started': gettingStarted,
  props,
  customization,
  theming,
  grid,
  native,
}

function NotFound() {
  return (
    <div style={{ padding: 48 }}>
      <h1>Not found</h1>
      <a href="#/" style={{ color: 'var(--vsl-primary)' }}>
        Back home
      </a>
    </div>
  )
}

function App() {
  const route = useRoute()
  const [path] = route.split('#')
  useAnchorScroll(route)
  useEffect(() => {
    const title = path.startsWith('/components/')
      ? pageBySlug(path.slice(12))?.title
      : GUIDES.find((g) => `/docs/${g.slug}` === path)?.title
    document.title = title ? `${title} · VesselUI` : 'VesselUI — one design, two renderers'
  }, [path])

  if (path === '/' || path === '') {
    return (
      <>
        <LandingBar route={route} />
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
    <VesselGlobalStyle fonts />
    <SiteProvider>
      <App />
    </SiteProvider>
  </StrictMode>,
)
