// Table and Pagination.
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('a long table', () => {
  // happy-dom has no layout: rows are 40 high here and every tenth 100, the place is 300 wide and 400 high.
  const heightOf = (n: number) => (n % 10 === 5 ? 100 : 40)
  let resized = () => {}
  /** What the content of the place takes, by the first row drawn. */
  let wide = (_from: number) => 300
  let width = 300
  /** What `offsetWidth` leaves out of it. */
  let broken = 0
  /** How many times the widths of the columns were taken. */
  let measured = 0
  beforeEach(() => {
    wide = () => 300
    width = 300
    broken = 0
    const isPlace = (el: Element) => el.classList.contains('vsl-table__scroll')
    const size = (of: string, get: (el: Element) => number) =>
      vi.spyOn(HTMLElement.prototype, of as 'clientWidth', 'get').mockImplementation(function (this: Element) {
        return isPlace(this) ? get(this) : 0
      })
    size('clientHeight', () => 400)
    size('clientWidth', () => width)
    size('offsetWidth', () => width)
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => wide(names()[0] ?? 0))
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const name = this.querySelector('[role=rowheader], th[scope=row]')?.textContent
      return new DOMRect(0, 0, isPlace(this) ? width + broken : 0, name ? heightOf(Number(name.slice(5))) : 0)
    })
    measured = 0
    const real = window.getComputedStyle.bind(window)
    vi.stubGlobal('getComputedStyle', (el: Element) => {
      if (el.tagName !== 'TH') return real(el)
      measured++
      return { width: '123.46px' }
    })
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(f: () => void) {
          const before = resized
          resized = () => {
            before()
            f()
          }
        }
        observe() {}
        disconnect() {}
      },
    )
  })
  afterEach(() => {
    resized = () => {}
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  interface Line {
    id: number
    name: string
  }
  const line = (id: number): Line => ({ id, name: `Line ${id}` })
  const rows = Array.from({ length: 1000 }, (_, i) => line(i))
  const columns: TableColumn<Line>[] = [{ key: 'name', title: 'Name', sortable: true }]
  const long = (more = {}) => <Table caption="Lines" columns={columns} rows={rows} maxHeight={400} {...more} />
  const names = () => [...document.querySelectorAll('tbody th')].map((c) => Number(c.textContent?.slice(5)))
  const place = () => document.querySelector('.vsl-table__scroll') as HTMLElement
  const gaps = () =>
    [...document.querySelectorAll<HTMLElement>('.vsl-table__gap')].map((g) => parseFloat(g.style.height))
  const scrollTo = (y: number) => {
    place().scrollTop = y
    fireEvent.scroll(place())
  }
  const head = () => document.querySelector('thead th') as HTMLElement
  /** Where the row `id` begins, by the heights that stand in the document. */
  const top = (id: number) => {
    let y = 0
    for (const tr of document.querySelectorAll('tbody tr')) {
      const n = tr.querySelector('th')?.textContent?.slice(5)
      if (Number(n) === id) return y
      y += n ? heightOf(Number(n)) : parseFloat((tr.firstElementChild as HTMLElement).style.height)
    }
    return Number.NaN
  }

  it('draws the rows in sight and some around them, and says how many there are', () => {
    render(long())
    const drawn = names()
    expect([drawn[0], drawn.length < 40, drawn.length >= 20]).toEqual([0, true, true])
    expect(screen.getByRole('table').getAttribute('aria-rowcount')).toBe('1001')
    expect(screen.getAllByRole('row').map((r) => r.getAttribute('aria-rowindex'))).toEqual(
      Array.from({ length: drawn.length + 1 }, (_, i) => String(i + 1)),
    )
    scrollTo(20_000)
    expect(gaps()).toHaveLength(2)
    const inSight = names().filter(
      (id) => top(id) + heightOf(id) > place().scrollTop && top(id) < place().scrollTop + 400,
    )
    expect(inSight.length).toBeGreaterThan(5)
    expect(names()[0]).toBeLessThan(inSight[0] as number)
    expect(names().at(-1)).toBeGreaterThan(inSight.at(-1) as number)
    scrollTo(999_999)
    expect(names().at(-1)).toBe(999)
  })

  it('draws them all without `maxHeight`, with few rows', () => {
    const { rerender } = render(long({ maxHeight: undefined }))
    expect([names().length, screen.getByRole('table').getAttribute('aria-rowcount')]).toEqual([1000, null])
    rerender(long({ rows: rows.slice(0, 100) }))
    expect([names().length, head().style.minWidth]).toEqual([100, ''])
  })

  it('rows that come in above leave those in sight where they are', () => {
    const { rerender } = render(long())
    scrollTo(20_000)
    const id = names().find((n) => top(n) >= place().scrollTop) as number
    const before = top(id) - place().scrollTop
    rerender(long({ rows: [line(1001), line(1002), ...rows] }))
    expect(place().scrollTop).toBeGreaterThan(20_070)
    expect(top(id) - place().scrollTop).toBeCloseTo(before, 0)
  })

  it('the row with the focus stays, and those beside it', () => {
    render(long({ onRowClick: () => {} }))
    act(() => button('Line 3').focus())
    scrollTo(20_000)
    expect(names().slice(0, 3)).toEqual([2, 3, 4])
    expect(document.activeElement).toBe(button('Line 3'))
    act(() => button(`Line ${names()[10]}`).focus())
    scrollTo(0)
    expect(names()[0]).toBe(0)
    expect(document.activeElement?.isConnected && document.activeElement.tagName).toBe('BUTTON')
  })

  it('another order starts at the top', () => {
    render(long())
    scrollTo(20_000)
    fireEvent.click(button('Name'))
    fireEvent.click(button('Name'))
    expect([place().scrollTop, names()[0]]).toEqual([0, 999])
  })

  it('holds the widths of the columns, and takes them anew for a longer word or another place', () => {
    render(long())
    expect([head().style.minWidth, measured]).toEqual(['123.4px', 1])
    scrollTo(8000)
    expect(measured).toBe(1)
    wide = () => (head().style.minWidth ? 340 : 300) // longer words: they fit once the columns are let go
    scrollTo(20_000)
    expect([head().style.minWidth, measured]).toEqual(['123.4px', 2])
    wide = () => 300
    width = 200
    act(resized)
    expect(measured).toBe(3)
  })

  it('a table wider than its place is measured once', () => {
    wide = () => 700
    render(long())
    scrollTo(20_000)
    expect(measured).toBe(1)
  })

  it('a place of a broken width: the rows left out take the height they had', () => {
    broken = 0.4
    render(long())
    for (let y = 0; y <= 4000; y += 200) scrollTo(y)
    const first = names()[0] as number
    expect(first).toBeGreaterThan(40)
    expect(gaps()[0]).toBeCloseTo(
      rows.slice(0, first).reduce((sum, r) => sum + heightOf(r.id), 0),
      3,
    )
  })

  it('one that was short meanwhile does not scroll to where it was before', () => {
    const { rerender } = render(long())
    scrollTo(20_000)
    rerender(long({ rows: rows.slice(0, 50) }))
    scrollTo(0)
    rerender(long({ rows: [line(1001), line(1002), ...rows] }))
    expect([place().scrollTop, names()[0]]).toEqual([0, 1001])
  })

  it('two rows of one id do not upset it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(long({ rows: [line(4), { id: 4, name: 'Line 5' }, ...rows] }))
    expect(names().slice(0, 3)).toEqual([4, 5, 0])
  })
})
