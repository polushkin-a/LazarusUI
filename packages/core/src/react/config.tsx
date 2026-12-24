// What an app sets once for every component below: its words and its language. VesselProvider holds it.
import { createContext, type ReactNode, useContext, useMemo } from 'react'
import { type AppLabels, type Labels, type LabelsOf, labelsFor, mergeLabels } from '../labels'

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

/** The language of dates, numbers and text order: a component's own `locale`, else that of the VesselProvider;
 * `undefined` leaves it to the platform. */
export function useLocale(own?: string): string | undefined {
  const { locale } = useContext(ConfigContext)
  return own ?? locale
}
