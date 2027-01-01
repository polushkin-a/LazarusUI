// The basic components' rows of the parity table, in React DOM. sections/basicsNative.tsx is the React Native twin: the
// same specimens line for line (parity.test.ts checks).
import { type ReactNode, useState } from 'react'
import { Accordion, Alert, Avatar, AvatarGroup, Badge, Button, Card, IconButton, Link, Note } from '@unspoken/vessel-ui'
import * as D from '../parity/data'
import { Row } from './Row.web'

const Picture = ({ height }: { height: number }) => (
  <img src={D.PICTURE} alt="" style={{ height, objectFit: 'cover' }} />
)

export const BASICS: Record<string, () => ReactNode> = {
  avatar: () => (
    <Row col>
      <Row>
        <Avatar name="Ada Lovelace" src={D.PICTURE} status="online" />
        <Avatar name="Ada Lovelace" status="away" />
        <Avatar name="Grace" tone="tertiary" status="busy" />
        <Avatar tone="neutral" status="offline" />
        <Avatar name="Alan Turing" shape="square" tone="ok" status="online" />
        <Avatar name="Alan Turing" size="small" />
        <Avatar name="Alan Turing" size="large" tone="primary" />
        <Avatar name="Alan Turing" size={72} shape="square" src={D.PICTURE} />
      </Row>
      <AvatarGroup max={3} total={12}>
        <Avatar name="Ada Lovelace" src={D.PICTURE} />
        <Avatar name="Grace Hopper" tone="tertiary" />
        <Avatar name="Alan Turing" tone="ok" />
        <Avatar name="Katherine Johnson" />
      </AvatarGroup>
    </Row>
  ),
  card: function Ca() {
    const [n, setN] = useState(0)
    return (
      <Row col>
        <Card
          title="Weekly report"
          sub="Updated 5 minutes ago"
          icon="description"
          right={<IconButton icon="download" title="Download" />}
          footer={
            <Button size="small" variant="tonal" onClick={() => {}}>
              Share
            </Button>
          }
        >
          Visits grew by 12% compared with the week before.
        </Card>
        <Card
          variant="elevated"
          title="Evening hills"
          sub={`Pressed ${n} times`}
          media={<Picture height={120} />}
          onClick={() => setN(n + 1)}
          right={<Badge tone="pc">New</Badge>}
        />
        <Card variant="outlined" title="Archive" sub="Nothing here yet" icon="folder" onClick={() => {}} disabled />
      </Row>
    )
  },
  accordion: () => <Accordion items={D.FAQ} defaultValue={['sync']} />,
  alert: () => (
    <Row col>
      <Alert title="A new version is ready" action={{ label: 'What is new', onClick: () => {} }} onClose={() => {}}>
        It installs the next time you restart.
      </Alert>
      <Alert tone="ok" title="Payment received" />
      <Alert tone="warn" title="Storage is almost full">
        Free up some space to keep syncing.
      </Alert>
      <Alert tone="crit" title="Could not save your changes" action={{ label: 'Try again', onClick: () => {} }}>
        The server did not answer.
      </Alert>
    </Row>
  ),
  link: () => (
    <Row col>
      <Note>
        Read the <Link href="#guide">short guide</Link> or the{' '}
        <Link href="https://www.w3.org/WAI/ARIA/apg/" external>
          full one
        </Link>
        .
      </Note>
      <Note tone="warn">
        Your trial ends soon.{' '}
        <Link href="#plans" tone="inherit">
          See the plans
        </Link>
      </Note>
    </Row>
  ),
}
