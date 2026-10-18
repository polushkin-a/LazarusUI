// Shared layout for the component gallery (mirrors Ref - Components): a numbered section card with a
// description, a wrapping lane of specimen columns, and a mono caption under each specimen.
import styled from 'styled-components'

export const Card = styled.div`
  background: var(--s1);
  border-radius: 28px;
  padding: 24px 26px 26px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
`
const Head = styled.div`
  display: flex;
  align-items: baseline;
  gap: 12px;
`
const Num = styled.span`
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  color: var(--primary);
`
const Title = styled.span`
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--on);
`
const Desc = styled.div`
  font-size: 13.5px;
  color: var(--on-var);
  line-height: 1.5;
  margin-top: -8px;
  max-width: 760px;
`
export function Sec({
  n,
  title,
  desc,
  children,
}: {
  n: string
  title: string
  desc?: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <Head>
        <Num>{n}</Num>
        <Title>{title}</Title>
      </Head>
      {desc && <Desc>{desc}</Desc>}
      {children}
    </Card>
  )
}

export const Lane = styled.div<{ $end?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  gap: 22px 26px;
  align-items: ${(p) => (p.$end ? 'flex-end' : 'flex-start')};
`
const ColWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
  align-items: flex-start;
`
const Caption = styled.span`
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--on-var);
  line-height: 1.35;
`
export function Col({ cap, w, children }: { cap?: string; w?: number; children: React.ReactNode }) {
  return (
    <ColWrap style={w ? { width: w } : undefined}>
      <div style={w ? { width: w } : undefined}>{children}</div>
      {cap && <Caption>{cap}</Caption>}
    </ColWrap>
  )
}

// A small uppercase sub-label used between specimen groups inside a section (canon: the little heading rows).
export const SubLabel = styled.div`
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--on-var);
  margin-top: 4px;
`
