// One component page: title + summary, the standalone import, live demos, the API tables generated from the
// TypeScript sources, the component's tokens and its keyboard / screen-reader notes.
import { Badge, Row, Stack, Text } from '@vessel-ui/web'
import type { ReactNode } from 'react'
import { el } from '../el'
import api from '../api.json'
import nativeApi from '../api-native.json'
import type { DocPage } from '../content'
import { Code, Live } from '../live/Live'
import { href } from '../router'

type Api = Record<
  string,
  {
    file: string
    extends: string[]
    props: { name: string; type: string; required: boolean; description: string; default?: string }[]
  }
>
const API = api as Api
const NATIVE = nativeApi as Api

const H2 = el('h2', 'site-h2')
const H3 = el('h3', 'site-h3')
const P = el('p', 'site-p')
const TableWrap = el('div', 'site-table-wrap')
const Table = el('table', 'site-table')

/** `backticks` → <code>. */
function md(text: string): ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((t, i) => (t.startsWith('`') ? <code key={i}>{t.slice(1, -1)}</code> : t))
}

function PropsTable({ name, native }: { name: string; native?: boolean }) {
  const a = (native ? NATIVE : API)[name]
  if (!a) return null
  return (
    <>
      <H3 id={`${native ? 'native' : 'api'}-${name}`}>{name}</H3>
      <P>
        {a.extends.length > 0 && native && (
          <>
            Also takes <code>style</code> and every <a href={href('/docs/native')}>layout prop</a> (<code>width</code>,{' '}
            <code>flex</code>, <code>margin</code>…).{' '}
          </>
        )}
        {a.extends.length > 0 && !native && (
          <>
            Also takes every <a href={href('/docs/customization')}>style & layout prop</a> (<code>className</code>,{' '}
            <code>style</code>, <code>width</code>, <code>flex</code>, <code>margin</code>…), <code>ref</code> and the
            root element's native attributes.{' '}
          </>
        )}
        Source:{' '}
        <code>
          packages/{native ? 'native' : 'web'}/src/{a.file}
        </code>
      </P>
      <TableWrap>
        <Table>
          <thead>
            <tr>
              <th>Prop</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {a.props.map((p) => (
              <tr key={p.name}>
                <td>
                  <code style={{ color: 'var(--vsl-primary)', fontWeight: 700 }}>
                    {p.name}
                    {p.required ? '*' : ''}
                  </code>
                </td>
                <td>
                  <code style={{ color: 'var(--vsl-tertiary)' }}>{p.type}</code>
                </td>
                <td>{p.default ? <code>{p.default}</code> : <span style={{ color: 'var(--vsl-on-var)' }}>—</span>}</td>
                <td style={{ color: 'var(--vsl-on-var)' }}>{md(p.description)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </TableWrap>
    </>
  )
}

export function ComponentPage({ page }: { page: DocPage }) {
  const native = page.platform === 'native'
  const from = `@vessel-ui/${native ? 'native' : 'web'}`
  const names = page.imports.join(', ')
  // The React Native twins of a web page's components.
  const twins = native ? [] : page.api.filter((n) => NATIVE[n])
  return (
    <article>
      <Stack gap={8}>
        <Row gap={8}>
          <Badge tone="pc">{page.group}</Badge>
          <Badge mono>
            {from}/{page.module}
          </Badge>
        </Row>
        <Text as="h1" variant="title" size="clamp(2rem, 4vw, 2.75rem)" style={{ margin: '8px 0 0' }}>
          {page.title}
        </Text>
        <P style={{ fontSize: 18 }}>{md(page.summary)}</P>
      </Stack>
      <H2 id="import">Import</H2>
      {native ? (
        <Code lang="tsx">{`import { ${names} } from '${from}/${page.module}'`}</Code>
      ) : (
        <>
          <P>From the package root, or from the component's own module — it pulls in nothing else.</P>
          <Code lang="tsx">{`import { ${names} } from '${from}/${page.module}'\n// or\nimport { ${names} } from '${from}'`}</Code>
        </>
      )}
      {page.demos.map((d) => (
        <section key={d.title}>
          <H2 id={d.title.toLowerCase().replace(/\W+/g, '-')}>{d.title}</H2>
          {d.text && <P>{md(d.text)}</P>}
          {native ? <Code lang="tsx">{d.code}</Code> : <Live code={d.code} center={d.center} />}
        </section>
      ))}
      {page.tokens && (
        <>
          <H2 id="tokens">Tokens</H2>
          <P>
            Set any of these on the component (<code>style</code>), on a parent, or globally in CSS. Unset, they follow{' '}
            <code>--vsl-scale</code>, <code>--vsl-font-scale</code> and <code>--vsl-radius-scale</code>.
          </P>
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Default</th>
                </tr>
              </thead>
              <tbody>
                {page.tokens.map(([k, v]) => (
                  <tr key={k}>
                    <td>
                      <code style={{ color: 'var(--vsl-warn)' }}>{k}</code>
                    </td>
                    <td>
                      <code>{v}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        </>
      )}
      {page.a11y && (
        <>
          <H2 id="accessibility">Accessibility</H2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {page.a11y.map((t) => (
              <li key={t}>
                <P>{md(t)}</P>
              </li>
            ))}
          </ul>
        </>
      )}
      <H2 id="api">API</H2>
      {page.api.map((n) => (
        <PropsTable key={n} name={n} native={native} />
      ))}
      {twins.length > 0 && (
        <>
          <H2 id="react-native">React Native</H2>
          <P>
            The same component in <code>@vessel-ui/native</code>. How the two differ in general is in the{' '}
            <a href={href('/docs/native')}>React Native guide</a>.
          </P>
          <Code lang="tsx">{`import { ${twins.join(', ')} } from '@vessel-ui/native'`}</Code>
          {twins.map((n) => (
            <PropsTable key={n} name={n} native />
          ))}
        </>
      )}
    </article>
  )
}
