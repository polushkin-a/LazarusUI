// What an app sets once for every component below: its words and its language. VesselProvider holds it.
import { createContext, type ReactNode, useCallback, useContext, useMemo, useSyncExternalStore } from 'react'
import { type AppLabels, type Labels, type LabelsOf, labelsFor, mergeLabels } from '../labels'
import { writeNumber } from '../number'

interface Config {
  labels: AppLabels
  locale?: string
}
const ConfigContext = createContext<Config>({ labels: {} })

export function ConfigProvider({
  labels,
  locale,
  children,
}: {
  labels?: AppLabels
  locale?: string
  children?: ReactNode
}) {
  const above = useContext(ConfigContext)
  const config = useMemo(
    () => ({ labels: mergeLabels(above.labels, labels), locale: locale ?? above.locale }),
    [above, labels, locale],
  )
  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>
}

/** The words of a component: from its own `labels`, else from the VesselProvider, else in English. */
export const useLabels = <K extends keyof Labels>(name: K, own?: LabelsOf<K>): Labels[K] => {
  const app = useContext(ConfigContext).labels[name] as LabelsOf<K> | undefined
  return useMemo(() => labelsFor(name, app, own), [name, app, own])
}

const never = () => () => {}

/** The language of dates, numbers and text order: a component's own `locale`, else that of the VesselProvider;
 * `undefined` leaves it to the platform. A page made on a server has none to go by, and the browser's may be another:
 * there it is English, on the server and for the browser's first render, so that the two match. */
export function useLocale(own?: string): string | undefined {
  const { locale } = useContext(ConfigContext)
  const fallback = useSyncExternalStore(
    never,
    () => undefined,
    () => 'en-US',
  )
  return own ?? locale ?? fallback
}

/** Writes a number the way the VesselProvider's `locale` does ("1 234,5"); as `String` does without one. */
export function useNumberText(): (v: number) => string {
  const { locale } = useContext(ConfigContext)
  return useCallback((v: number) => (locale ? writeNumber(v, { locale }) : String(v)), [locale])
}
