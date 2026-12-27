import type { DocPage } from './types'

export const TABLE: DocPage = {
  slug: 'table',
  title: 'Table',
  group: 'Data display',
  summary: 'Rows of data under named columns, with sorting, selection and pages.',
  imports: ['Table'],
  api: ['Table'],
  demos: [
    {
      title: 'Columns and sorting',
      text: 'A column shows the field named by its `key`, or what `value` returns; `render` draws something else in the cell. A press on a head sorts up, then down, then goes back. Rows without a value go last either way.',
      code: `<Table
  caption="Planets"
  width="100%"
  defaultSort={{ key: 'moons', dir: 'desc' }}
  columns={[
    { key: 'name', title: 'Name', sortable: true },
    { key: 'kind', title: 'Kind', render: (p) => <Badge tone="neutral">{p.kind}</Badge> },
    { key: 'moons', title: 'Moons', align: 'end', sortable: true },
  ]}
  rows={[
    { id: 'mars', name: 'Mars', kind: 'Rock', moons: 2 },
    { id: 'jupiter', name: 'Jupiter', kind: 'Gas', moons: 97 },
    { id: 'venus', name: 'Venus', kind: 'Rock', moons: 0 },
    { id: 'saturn', name: 'Saturn', kind: 'Gas', moons: 274 },
  ]}
/>`,
    },
    {
      title: 'Selection, pages and a press on a row',
      text: 'The checkbox in the head takes the rows on the page; rows selected on other pages stay selected.',
      code: `function Demo() {
  const [selected, setSelected] = useState(['3'])
  const [open, setOpen] = useState('nothing yet')
  const rows = Array.from({ length: 23 }, (_, i) => ({ id: String(i + 1), name: 'Photo ' + (i + 1), size: ((i * 37) % 90) / 10 + 1 }))
  return (
    <Stack gap={12} width="100%">
      <Table
        aria-label="Photos"
        columns={[
          { key: 'name', title: 'Name', sortable: true },
          { key: 'size', title: 'Size', align: 'end', sortable: true, render: (r) => r.size.toFixed(1) + ' MB' },
        ]}
        rows={rows}
        pageSize={5}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        onRowClick={(row) => setOpen(row.name)}
      />
      <Text color="muted">{selected.length} selected · opened: {open}</Text>
    </Stack>
  )
}`,
    },
    {
      title: 'A long table that scrolls under its head',
      text: 'With `maxHeight` a table of more than 100 rows draws only those in sight, whatever their heights.',
      code: `<Table aria-label="Numbers" dense maxHeight={180} width="100%"
  columns={[
    { key: 'id', title: 'Number' },
    { key: 'square', title: 'Square', align: 'end', value: (r) => r.id ** 2 },
    { key: 'cube', title: 'Cube', align: 'end', value: (r) => r.id ** 3 },
  ]}
  rows={Array.from({ length: 10000 }, (_, i) => ({ id: i + 1 }))}
/>`,
    },
    {
      title: 'Loading and empty',
      code: `<Stack gap={16} width="100%">
  <Table aria-label="Loading" loading columns={[{ key: 'name', title: 'Name' }, { key: 'size', title: 'Size', align: 'end' }]} rows={[]} />
  <Table aria-label="Empty" empty="No photos yet" columns={[{ key: 'name', title: 'Name' }, { key: 'size', title: 'Size', align: 'end' }]} rows={[]} />
</Stack>`,
    },
    {
      title: 'Rows from a server',
      text: 'Give the rows of one page, `total` for their number on all pages and `manualSort`, and load again on `onSortChange` and `onPageChange`.',
      code: `function Demo() {
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState(null)
  const total = 40
  // stands in for a request
  const all = Array.from({ length: total }, (_, i) => ({ id: i + 1, name: 'Order ' + (i + 1) }))
  const rows = (sort?.dir === 'desc' ? all.reverse() : all).slice(page * 4, page * 4 + 4)
  return (
    <Table aria-label="Orders" width="100%" columns={[{ key: 'name', title: 'Name', sortable: true }]} rows={rows}
      manualSort sort={sort} onSortChange={setSort} pageSize={4} page={page} onPageChange={setPage} total={total} />
  )
}`,
    },
  ],
  tokens: [
    ['--vsl-table-bg', 'var(--vsl-s1)'],
    ['--vsl-table-radius', '18'],
    ['--vsl-table-row-height', '48 (dense 36)'],
    ['--vsl-table-cell-padding', '14'],
    ['--vsl-table-font-size', '14'],
  ],
  a11y: [
    'A real `<table>`, named by `caption` or `aria-label`. The first column holds the row headers, so put the name of the thing there.',
    'A sortable head is a button, and its column says the order with `aria-sort`.',
    'With `onRowClick` the content of the first cell is a button that covers the row; a tick or a link in another cell stays its own control.',
    'A table without `maxHeight` draws every row it shows: 2000 are fine, 10 000 are slow. Give a long one a `maxHeight` or a `pageSize`.',
    'Of a long table with `maxHeight` only the rows in sight are drawn. A screen reader is told how many there are, and the row with the focus stays, so Tab goes on from it; but the search of the browser and a print find only what is drawn, and a cell that scrolls away forgets what it kept in its own state.',
    'A table wider or higher than its place can be reached with Tab and scrolled with the arrow keys.',
  ],
}

export const PAGINATION: DocPage = {
  slug: 'pagination',
  title: 'Pagination',
  group: 'Navigation',
  summary: 'The numbers of the pages, with arrows around them.',
  imports: ['Pagination'],
  api: ['Pagination'],
  demos: [
    {
      title: 'Basics',
      text: '`page` counts from 0, as in `PageStrip`. The first and the last page are always there, and the buttons keep their places from page to page.',
      code: `<Stack gap={16}>
  <Pagination count={5} />
  <Pagination count={20} defaultPage={9} />
  <Pagination count={20} defaultPage={9} siblings={2} />
</Stack>`,
    },
    {
      title: 'Compact and disabled',
      code: `<Row gap={24} wrap>
  <Pagination compact count={12} defaultPage={2} />
  <Pagination disabled count={3} />
</Row>`,
    },
  ],
  tokens: [
    ['--vsl-pagination-size', '36'],
    ['--vsl-pagination-radius', '12'],
  ],
  a11y: [
    'A `navigation` landmark with a list of buttons; the current one is marked with `aria-current="page"`. With several on a page give each its own `labels.nav`.',
    'The arrows keep focus on the first and the last page, where they do nothing.',
  ],
}
