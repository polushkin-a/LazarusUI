// Table and Pagination.
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { Pagination } from './pagination'
import { Table, type TableColumn } from './table'

const button = (name: string) => screen.getByRole('button', { name })

describe('Pagination', () => {
  it('goes to a page, stops at the ends, and names its buttons', () => {
    const onChange = vi.fn()
    const labels = { previous: '[Þŕév]', next: '[Ñéxţ]', page: (n: number) => `[Þ ${n}]` }
    render(<Pagination count={10} defaultPage={8} onPageChange={onChange} labels={labels} />)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['', '1', '6', '7', '8', '9', '10', ''])
    fireEvent.click(button('[Þ 9]'))
    fireEvent.click(button('[Ñéxţ]'))
    fireEvent.click(button('[Ñéxţ]'))
    fireEvent.click(button('[Þ 1]'))
    fireEvent.click(button('[Þŕév]'))
    expect(onChange.mock.calls).toEqual([[9], [0]])
  })

  it('compact and disabled', () => {
    const onChange = vi.fn()
    const { rerender } = render(<Pagination compact count={3} page={7} onPageChange={onChange} />)
    expect(screen.getByRole('navigation', { name: 'Pages' }).textContent).toBe('3 / 3')
    rerender(<Pagination disabled count={3} page={0} onPageChange={onChange} />)
    fireEvent.click(button('Page 2'))
    expect(onChange).not.toHaveBeenCalled()
  })
})

interface File {
  id: string
  name: string
  size: number | null
}
describe('Table', () => {
  const rows: File[] = [
    { id: 'a', name: 'File 10', size: 3 },
    { id: 'b', name: 'File 2', size: null },
    { id: 'c', name: 'File 1', size: 20 },
  ]
  const columns: TableColumn<File>[] = [
    { key: 'name', title: 'Name', sortable: true },
    { key: 'size', title: 'Size', align: 'end', sortable: true, width: 120 },
  ]
  const names = () => screen.queryAllByRole('rowheader').map((c) => c.textContent)
  const box = (name: string) => screen.getByRole('checkbox', { name })

  it('sorts by a column, and its button says the order', () => {
    const labels = { ascending: '[üþ]', descending: '[ðöŵñ]' }
    render(<Table caption="Files" columns={columns} rows={rows} locale="en" labels={labels} />)
    expect(screen.getByRole('table', { name: 'Files' })).toBeTruthy()
    fireEvent.click(button('Name'))
    expect([names(), button('Name, [üþ]')]).toEqual([['File 1', 'File 2', 'File 10'], expect.anything()])
    fireEvent.click(button('Size'))
    fireEvent.click(button('Size, [üþ]'))
    expect([names(), screen.getAllByRole('columnheader')[1]?.getAttribute('aria-sort')]).toEqual([
      ['File 1', 'File 10', 'File 2'],
      'descending',
    ])
    fireEvent.click(button('Size, [ðöŵñ]'))
    expect(names()).toEqual(['File 10', 'File 2', 'File 1'])
  })

  it('selects a row and the page; pages keep the selection', () => {
    const onSelect = vi.fn()
    render(
      <Table
        columns={columns}
        rows={rows}
        pageSize={2}
        selectable
        defaultSelected={['c']}
        onSelectedChange={onSelect}
      />,
    )
    fireEvent.click(box('Select File 2'))
    expect(box('Select all').getAttribute('aria-checked')).toBe('mixed')
    fireEvent.click(box('Select all'))
    fireEvent.click(box('Select all'))
    expect(onSelect.mock.calls.map((c) => c[0])).toEqual([['c', 'b'], ['c', 'a', 'b'], ['c']])
    fireEvent.click(button('Next page'))
    expect([names(), box('Select File 1').getAttribute('aria-checked'), screen.getByText('3–3 of 3')]).toEqual([
      ['File 1'],
      'true',
      expect.anything(),
    ])
  })

  it('a row is pressed anywhere, and once; ticking it does not press it', () => {
    const onRowClick = vi.fn()
    render(<Table columns={columns} rows={rows} selectable onRowClick={onRowClick} />)
    fireEvent.click(box('Select File 10'))
    expect(onRowClick).not.toHaveBeenCalled()
    fireEvent.click(button('File 10'))
    expect(onRowClick.mock.calls).toEqual([[rows[0]]])
    fireEvent.click(screen.getByText('20'))
    expect(onRowClick.mock.lastCall).toEqual([rows[2]])
  })

  it('keeps the width its columns need when the place is narrower', () => {
    const { container } = render(<Table columns={columns} rows={rows} selectable pageSize={2} />)
    layout(container, 200, 100, true)
    expect(screen.getByRole('table').style.width).toBe('260px')
    expect(screen.getByRole('navigation').textContent).toBe('1 / 2') // no room for numbers
    layout(container, 400, 100, true)
    expect(screen.getByRole('table').style.width).toBe('400px') // and no more than its place, whatever the texts
  })

  it('pages from a server; without rows it says so, or shows that they are coming', () => {
    const range = (a: number, b: number, n: number) => `[${a}·${b}·${n}]`
    const { rerender } = render(
      <Table columns={columns} rows={rows} manualSort pageSize={3} page={1} total={8} labels={{ range }} />,
    )
    expect(screen.getByText('[4·6·8]')).toBeTruthy()
    rerender(<Table columns={columns} rows={[]} maxHeight={200} dense empty="[Ñö]" />)
    expect(screen.getByText('[Ñö]')).toBeTruthy()
    rerender(<Table columns={columns} rows={[]} loading labels={{ loading: '[Ļöåð]' }} />)
    expect([screen.getByText('[Ļöåð]'), screen.getByRole('table').getAttribute('aria-busy')]).toEqual([
      expect.anything(),
      'true',
    ])
  })
})

it('rows without an id are told apart by their place: a tick takes one of them', () => {
  const onSelect = vi.fn()
  const rows = [{ name: 'One' }, { name: 'Two' }, { name: 'Three' }]
  render(
    <Table
      caption="Rows"
      columns={[{ key: 'name', title: 'Name' }]}
      rows={rows}
      selectable
      onSelectedChange={onSelect}
    />,
  )
  fireEvent.click(screen.getAllByRole('checkbox')[2] as HTMLElement)
  expect(onSelect).toHaveBeenCalledWith(['#1'])
  expect(screen.getAllByRole('checkbox').map((c) => c.getAttribute('aria-checked'))).toEqual([
    'mixed',
    'false',
    'true',
    'false',
  ])
})
