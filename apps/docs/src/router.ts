// A hash router in one hook: `#/components/button` → '/components/button'. Hash routing keeps the static build
// working from any URL (GitHub Pages project path, a sub-folder) with no server rewrites.
import { useEffect, useState } from 'react'

const read = () => window.location.hash.replace(/^#/, '') || '/'

export function useRoute(): string {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => {
      setRoute(read())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const href = (path: string) => `#${path}`
export const go = (path: string) => {
  window.location.hash = path
}
