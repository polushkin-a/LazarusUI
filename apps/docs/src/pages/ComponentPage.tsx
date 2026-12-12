// One component page: title + summary, the standalone import, live demos, the API tables generated from the
// TypeScript sources, the component's tokens and its keyboard / screen-reader notes.
import { Badge, Row, Stack, Text } from '@lazarus-ui/web'
import type { ReactNode } from 'react'
import styled from 'styled-components'
import api from '../api.json'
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

export const H2 = styled.h2`
  margin: 48px 0 4px;
  font: 800 24px/1.2 var(--font-ui);
  letter-spacing: -0.02em;
  color: var(--on);
  scroll-margin-top: 88px;
`
const H3 = styled.h3`
  margin: 32px 0 4px;
  font: 700 18px/1.3 var(--font-ui);
  color: var(--on);
  scroll-margin-top: 88px;
`
export const P = styled.p`
  margin: 8px 0;
  font: 400 15px/1.65 var(--font-ui);
  color: var(--on-var);
  max-width: 72ch;
  & code {
    font: 500 0.9em var(--font-mono);
    color: var(--on);
    background: var(--s2);
    padding: 1px 6px;
    border-radius: 6px;
  }
  & a {
    color: var(--primary);
    text-underline-offset: 3px;
  }
`
const TableWrap = styled.div`
  overflow-x: auto;
  border-radius: 16px;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--outline) 70%, transparent);
  margin: 12px 0 8px;
`
const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font: 400 13.5px/1.5 var(--font-ui);
  color: var(--on);
  & th {
    text-align: left;
    font-weight: 700;
    font-size: 12px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--on-var);
    background: var(--s1);
    padding: 10px 14px;
  }
  & td {
    padding: 10px 14px;
    border-top: 1px solid color-mix(in srgb, var(--outline) 55%, transparent);
    vertical-align: top;
  }
  & td code {
    font: 500 12.5px/1.5 var(--font-mono);
    word-break: break-word;
  }
  & td:first-child code {
    white-space: nowrap;
    word-break: normal;
  }
`

/** `backticks` → <code>. */
export function md(text: string): ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((t, i) => (t.startsWith('`') ? <code key={i}>{t.slice(1, -1)}</code> : t))
}

function PropsTable({ name }: { name: string }) {
  const a = API[name]
  if (!a) return null
  return (
    <>
      <H3 id={`api-${name}`}>{name}</H3>
      <P>
        Also takes every <a href={href('/docs/customization')}>style & layout prop</a> (<code>className</code>,{' '}
        <code>style</code>, <code>width</code>, <code>flex</code>, <code>margin</code>…), <code>ref</code> and the root
        element's native attributes. Source: <code>packages/web/src/{a.file}</code>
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
                  <code style={{ color: 'var(--primary)', fontWeight: 700 }}>
                    {p.name}
                    {p.required ? '*' : ''}
                  </code>
                </td>
                <td>
                  <code style={{ color: 'var(--tertiary)' }}>{p.type}</code>
                </td>
                <td>{p.default ? <code>{p.default}</code> : <span style={{ color: 'var(--on-var)' }}>—</span>}</td>
                <td style={{ color: 'var(--on-var)' }}>{md(p.description)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </TableWrap>
    </>
  )
}

export function ComponentPage({ page }: { page: DocPage }) {
  return (
    <article>
      <Stack gap={8}>
        <Row gap={8}>
          <Badge tone="pc">{page.group}</Badge>
          <Badge mono>@lazarus-ui/web/{page.module}</Badge>
        </Row>
        <Text as="h1" variant="title" size="clamp(2rem, 4vw, 2.75rem)" style={{ margin: '8px 0 0' }}>
          {page.title}
        </Text>
        <P style={{ fontSize: 18 }}>{md(page.summary)}</P>
      </Stack>
      <H2 id="import">Import</H2>
      <P>From the package root, or from the component's own module — it pulls in nothing else.</P>
      <Code lang="tsx">{`import { ${page.imports.join(', ')} } from '@lazarus-ui/web/${page.module}'\n// or\nimport { ${page.imports.join(', ')} } from '@lazarus-ui/web'`}</Code>
      {page.demos.map((d) => (
        <section key={d.title}>
          <H2 id={d.title.toLowerCase().replace(/\W+/g, '-')}>{d.title}</H2>
          {d.text && <P>{md(d.text)}</P>}
          <Live code={d.code} center={d.center} />
        </section>
      ))}
      {page.tokens && (
        <>
          <H2 id="tokens">Tokens</H2>
          <P>
            Set any of these on the component (<code>style</code>), on a parent, or globally in CSS. Unset, they follow{' '}
            <code>--lz-scale</code>, <code>--lz-font-scale</code> and <code>--lz-radius-scale</code>.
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
                      <code style={{ color: 'var(--warn)' }}>{k}</code>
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
        <PropsTable key={n} name={n} />
      ))}
    </article>
  )
}
