export interface Demo {
  title: string
  /** One or two sentences above the example (markdown-ish: `code` is rendered as code). */
  text?: string
  /** A JSX expression, or code defining `function Demo()`. Every @unspoken/vessel-ui export and the React hooks are in
   * scope. */
  code: string
  center?: boolean
}

export type Group = 'Layout' | 'Inputs' | 'Selection' | 'Navigation' | 'Feedback' | 'Surfaces' | 'Data display' | 'Grid'

export interface DocPage {
  slug: string
  title: string
  group: Group
  /** One line under the title. */
  summary: string
  /** Which package the page is about (default `web`). A native page shows its examples as code, not live. */
  platform?: 'native'
  /** The entry its import line names. Default `@unspoken/vessel-ui`. */
  entry?: string
  /** Names exported for the import line. */
  imports: string[]
  /** api.json keys whose props tables to show. */
  api: string[]
  demos: Demo[]
  /** Component tokens (`--vsl-…`) with their default. */
  tokens?: [string, string][]
  /** Keyboard / screen-reader notes. */
  a11y?: string[]
}
