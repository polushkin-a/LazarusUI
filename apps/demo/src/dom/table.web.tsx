// The rows of Table and Pagination in the parity table, in React DOM. sections/tableNative.tsx is the React Native twin: the
// same specimens line for line (parity.test.ts checks).
import { type ReactNode, useState } from 'react'
import { Badge, Pagination, Table, type TableColumn } from '@unspoken/vessel-ui'
import * as D from '../parity/data'
import { Row } from './Row.web'

type Photo = (typeof D.PHOTOS)[number]
const columns: TableColumn<Photo>[] = [
  { key: 'name', title: 'Name', sortable: true },
  {
    key: 'kind',
    title: 'Kind',
    render: (p) => <Badge tone={p.kind === 'Raw' ? 'tertiary' : 'neutral'}>{p.kind}</Badge>,
  },
  { key: 'size', title: 'MB', align: 'end', sortable: true, width: 90 },
]
const frames: TableColumn<(typeof D.FRAMES)[number]>[] = [
  { key: 'name', title: 'Name', sortable: true },
  { key: 'kind', title: 'Kind', width: 80 },
]

export const TABLES: Record<string, () => ReactNode> = {
  table: function Tb() {
    const [selected, setSelected] = useState(['p2'])
    return (
      <Row col>
        <Table
          caption="Photos"
          columns={columns}
          rows={D.PHOTOS}
          defaultSort={{ key: 'size', dir: 'desc' }}
          pageSize={4}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          onRowClick={() => {}}
        />
        <Table aria-label="Low rows" dense maxHeight={150} columns={columns} rows={D.PHOTOS} />
        <Table aria-label="Frames" maxHeight={240} columns={frames} rows={D.FRAMES} onRowClick={() => {}} />
        <Table aria-label="Nothing yet" columns={columns} rows={[]} empty="No photos yet" />
      </Row>
    )
  },
  pagination: () => (
    <Row col>
      <Pagination count={20} defaultPage={9} />
      <Pagination compact count={12} defaultPage={2} />
      <Pagination count={3} disabled />
    </Row>
  ),
}
