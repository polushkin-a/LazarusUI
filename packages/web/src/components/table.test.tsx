// Table and Pagination.
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Pagination } from './pagination'
import { Table, type TableColumn } from './table'

const button = (name: string) => screen.getByRole('button', { name })

describe('Pagination', () => {
  const numbers = () => screen.getAllByRole('button').map((b) => b.textContent)

  it('goes to a page and keeps its places; the ends stay focusable but do nothing', () => {
    const onChange = vi.fn()
    render(<Pagination count={10} defaultPage={8} onPageChange={onChange} />)
    expect(numbers()).toEqual(['', '1', '6', '7', '8', '9', '10', ''])
    expect(button('Page 9').getAttribute('aria-current')).toBe('page')
    fireEvent.click(button('Page 9'))
    fireEvent.click(button('Next page'))
    expect(button('Next page').getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(button('Next page'))
    fireEvent.click(button('Page 1'))
    fireEvent.click(button('Previous page'))
    expect(onChange.mock.calls).toEqual([[9], [0]])
  })

  it('compact, disabled, in another language, and with a page past the end', () => {
    const onChange = vi.fn()
    const labels = { nav: '[Þåğéš]', previous: '[Þŕév]', next: '[Ñéxţ]', page: (n: number) => `[Þ ${n}]` }
    const { rerender } = render(<Pagination compact count={3} page={7} onPageChange={onChange} labels={labels} />)
    expect(screen.getByRole('navigation', { name: '[Þåğéš]' }).textContent).toBe('3 / 3')
    fireEvent.click(button('[Þŕév]'))
    expect(onChange.mock.calls).toEqual([[1]])
    rerender(<Pagination disabled count={3} page={0} onPageChange={onChange} labels={labels} />)
    fireEvent.click(button('[Þ 2]'))
    fireEvent.click(button('[Ñéxţ]'))
    expect(onChange).toHaveBeenCalledTimes(1)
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
    {
      key: 'size',
      title: 'Size',
      align: 'end',
      sortable: true,
      render: (r) => (r.size === null ? '—' : `${r.size} MB`),
    },
  ]
  const names = () => screen.queryAllByRole('rowheader').map((c) => c.textContent)
  const box = (name: string) => screen.getByRole('checkbox', { name })
  afterEach(() => void vi.unstubAllGlobals())

  it('is a table with named columns and rows; its caption names it', () => {
    render(<Table caption="Files" columns={columns} rows={rows} />)
    const table = screen.getByRole('table', { name: 'Files' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((c) => c.textContent),
    ).toEqual(['Name', 'Size'])
    expect([names(), screen.getByText('—').getAttribute('data-align')]).toEqual([
      ['File 10', 'File 2', 'File 1'],
      'end',
    ])
  })

  it('sorts by a column: up, down, and back; rows without a value stay last', () => {
    const onSort = vi.fn()
    render(<Table columns={columns} rows={rows} onSortChange={onSort} locale="en" />)
    fireEvent.click(button('Name'))
    expect(names()).toEqual(['File 1', 'File 2', 'File 10'])
    fireEvent.click(button('Size'))
    fireEvent.click(button('Size'))
    expect([names(), screen.getAllByRole('columnheader').map((c) => c.getAttribute('aria-sort'))]).toEqual([
      ['File 1', 'File 10', 'File 2'],
      [null, 'descending'],
    ])
    fireEvent.click(button('Size'))
    expect([names(), onSort.mock.lastCall]).toEqual([['File 10', 'File 2', 'File 1'], [null]])
  })

  it('manualSort shows and reports the order, and leaves the rows as they are', () => {
    const onSort = vi.fn()
    render(<Table columns={columns} rows={rows} manualSort sort={{ key: 'name', dir: 'asc' }} onSortChange={onSort} />)
    fireEvent.click(button('Name'))
    expect([names()[0], onSort.mock.calls]).toEqual(['File 10', [[{ key: 'name', dir: 'desc' }]]])
  })

  it('selects a row, and the page from its head; rows of other pages stay selected', () => {
    const onSelectedChange = vi.fn()
    const labels = { selectAll: '[Åļļ]', selectRow: (n: string) => `[${n}]` }
    render(
      <Table
        columns={columns}
        rows={rows}
        pageSize={2}
        selectable
        defaultSelected={['c']}
        {...{ onSelectedChange, labels }}
      />,
    )
    expect(box('[Åļļ]').getAttribute('aria-checked')).toBe('false')
    fireEvent.click(box('[File 2]'))
    expect(box('[Åļļ]').getAttribute('aria-checked')).toBe('mixed')
    fireEvent.click(box('[Åļļ]'))
    fireEvent.click(box('[Åļļ]'))
    fireEvent.click(box('[File 2]'))
    fireEvent.click(box('[File 2]'))
    expect(onSelectedChange.mock.calls.map((c) => c[0])).toEqual([
      ['c', 'b'],
      ['c', 'a', 'b'],
      ['c'],
      ['c', 'b'],
      ['c'],
    ])
  })

  it('pages: says where it is, and a new order starts from the first', () => {
    const onPage = vi.fn()
    render(<Table columns={columns} rows={rows} pageSize={2} onPageChange={onPage} locale="en" />)
    expect(screen.getByText('1–2 of 3')).toBeTruthy()
    fireEvent.click(button('Next page'))
    expect([names(), screen.getByText('3–3 of 3')]).toEqual([['File 1'], expect.anything()])
    fireEvent.click(button('Name'))
    expect([names(), onPage.mock.calls]).toEqual([
      ['File 1', 'File 2'],
      [[1], [0]],
    ])
  })

  it('pages from a server: the rows are the page, `total` counts the rest', () => {
    const range = (a: number, b: number, n: number) => `[${a}·${b}·${n}]`
    render(<Table columns={columns} rows={rows} pageSize={3} page={1} total={8} labels={{ range }} />)
    expect([names().length, screen.getByText('[4·6·8]')]).toEqual([3, expect.anything()])
    expect(button('Page 3')).toBeTruthy()
  })

  it('onRowClick: the first cell is a button; ticking the row does not press it', () => {
    const onRowClick = vi.fn()
    render(<Table columns={columns} rows={rows} selectable onRowClick={onRowClick} />)
    fireEvent.click(box('Select File 2'))
    expect(onRowClick).not.toHaveBeenCalled()
    fireEvent.click(button('File 2'))
    expect(onRowClick.mock.calls).toEqual([[rows[1]]])
  })

  it('a row without a name is still a named button', () => {
    render(<Table columns={columns} rows={[{ id: 'x', name: '', size: 1 }]} onRowClick={() => {}} />)
    expect(button('x')).toBeTruthy()
  })

  it('without rows: says so, or shows that they are coming', () => {
    const { rerender } = render(<Table columns={columns} rows={[]} selectable pageSize={5} empty="[Ñö]" />)
    expect([
      screen.getByText('[Ñö]').getAttribute('colspan'),
      (box('Select all') as HTMLButtonElement).disabled,
    ]).toEqual(['3', true])
    rerender(<Table columns={columns} rows={[]} loading labels={{ loading: '[Ļöåð]' }} />)
    expect([screen.getByRole('status').textContent, screen.getByRole('table').getAttribute('aria-busy')]).toEqual([
      '[Ļöåð]',
      'true',
    ])
    expect(document.querySelectorAll('.vsl-skeleton')).toHaveLength(3)
  })

  it('a key and a text of its own: `rowKey` and `value`, dates too', () => {
    const day = new Date(2026, 2, 1)
    render(
      <Table
        locale="de"
        columns={[{ key: 'day', title: 'Day', value: (r: { at: Date }) => r.at }]}
        rows={[{ at: day }]}
        rowKey={(r) => r.at.toISOString()}
      />,
    )
    expect(names()).toEqual(['1.3.2026'])
  })

  it('a table that scrolls can be reached and is named', () => {
    let measure = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(f: () => void) {
          measure = f
        }
        observe() {}
        disconnect() {}
      },
    )
    render(<Table aria-label="Files" columns={columns} rows={rows} maxHeight={90} pageSize={2} />)
    expect(screen.queryByRole('region')).toBeNull()
    const place = document.querySelector('.vsl-table__scroll') as HTMLElement
    vi.spyOn(place, 'scrollHeight', 'get').mockReturnValue(200)
    act(measure)
    expect([screen.getByRole('region', { name: 'Files' }).tabIndex, place.style.maxHeight]).toEqual([0, '90px'])
    expect(button('Page 2')).toBeTruthy()
    vi.spyOn(place, 'clientWidth', 'get').mockReturnValue(300)
    act(measure)
    expect(screen.getByRole('navigation').textContent).toBe('1 / 2') // no room for numbers
    place.scrollTop = 40
    fireEvent.click(button('Name'))
    expect(place.scrollTop).toBe(0)
  })
})

it('rows without an id are told apart by their place: a tick takes one of them', () => {
  const onSelect = vi.fn()
  const rows = [{ name: 'One' }, { name: 'Two' }, { name: 'Three' }]
  render(
    <Table
      aria-label="Rows"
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
