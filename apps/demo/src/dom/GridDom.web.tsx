import { useEffect, useMemo, useRef, useState } from 'react'
import { type Theme, TileStateContext } from '@vessel-ui/native'
import { Button, contentPages, GridCanvas, IconButton, PageStrip, UNDO_MS, UndoBar } from '@vessel-ui/web'
import { type DemoItem, SIZES } from '../data'
import { DemoTile } from '../DemoTile'
import { demoDims, demoRules, type GridSettings, newTile, place, useDemoLayout } from '../gridDemo'

const mono = { font: '400 12px var(--vsl-font-mono)', color: 'var(--vsl-on-var)' }

/** The same dashboard on the DOM grid: always editable. Click selects (pads → arrows resize one cell), press-and-
 * hold or drag moves, holding a dragged tile past the frame's side flips the page, Ctrl/⌘-click activates. The
 * page's controls set the phone's orientation, the cell size and the collision rules. */
export function GridDom({ t, s }: { t: Theme; s: GridSettings }) {
  const { cols, rows, cell, gap, width, height } = demoDims(s)
  const rules = useMemo(() => demoRules(s), [s])
  const [items, setItems] = useDemoLayout(cols, rows)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [removed, setRemoved] = useState<DemoItem | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const pages = contentPages(items, rows)
  // Every page with tiles, the one shown, and one blank page past the last (where a drag may flip).
  const total = Math.max(pages, page + 1)

  // A turn of the phone or a bigger cell can leave fewer pages: step back to the blank one past the last.
  useEffect(() => {
    if (page > pages) setPage(pages)
  }, [page, pages])

  useEffect(() => {
    if (!removed) return
    const id = setTimeout(() => setRemoved(null), UNDO_MS)
    return () => clearTimeout(id)
  }, [removed])

  const put = (item: DemoItem, keepSpot: boolean) => {
    const next = place(item, items, page, cols, rows, rules, keepSpot)
    if (next) {
      setItems(next)
      // show where it landed (a full page — or a rule — can send it further on)
      const landed = next.find((w) => w.key === item.key)
      if (landed) setPage(Math.floor(landed.y / rows))
    }
    setNote(next ? null : 'no room the rules allow')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <span style={{ ...mono, height: 40, display: 'flex', alignItems: 'center' }}>
        {note ?? 'click selects · drag moves · hold past the frame edge flips · ⌘/Ctrl-click activates'}
      </span>
      <div
        style={{
          display: 'flex',
          flexDirection: s.landscape ? 'row' : 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div
          ref={frame}
          style={{
            padding: 16,
            borderRadius: 36,
            background: 'var(--vsl-bg)',
            border: '8px solid var(--vsl-s3)',
            width,
            height,
            boxSizing: 'content-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <GridCanvas
            items={items}
            onChange={setItems}
            rules={rules}
            cell={cell}
            gap={gap}
            cols={cols}
            rows={rows}
            page={page}
            onPageChange={setPage}
            maxPage={pages}
            vertical={s.landscape}
            allowedSizes={(it) => SIZES[it.kind]}
            selectedKey={selected}
            onSelect={setSelected}
            onActivate={(it) => setNote(`activated “${it.label}”`)}
            onRemove={(key) => {
              setRemoved(items.find((w) => w.key === key) ?? null)
              setItems((prev) => prev.filter((w) => w.key !== key))
              setSelected(null)
            }}
            flipZone={() => frame.current}
            renderTile={(it, st) => (
              <TileStateContext.Provider value={{ hover: st.hover }}>
                <DemoTile t={t} item={it} width={st.width} height={st.height} />
              </TileStateContext.Provider>
            )}
          />
        </div>
        <PageDots landscape={s.landscape} total={total} page={page} onPage={setPage} />
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <IconButton
          icon="chevron_left"
          size={40}
          title="Previous page"
          disabled={page === 0}
          onClick={() => setPage(page - 1)}
        />
        <span style={{ ...mono, color: 'var(--vsl-on)', minWidth: 92, textAlign: 'center' }}>
          {`Page ${page + 1} of ${total}`}
        </span>
        <IconButton
          icon="chevron_right"
          size={40}
          title="Next page"
          disabled={page >= total - 1}
          onClick={() => setPage(page + 1)}
        />
        <Button variant="tonal" icon="add" onClick={() => put(newTile(items), false)}>
          Add tile
        </Button>
      </div>
      {/* the big page selector: cards per page, plus one that opens an empty page */}
      <PageStrip count={total} page={page} onPageChange={setPage} onAdd={() => setPage(pages)} />
      {removed ? (
        <UndoBar
          label={`${removed.label} removed`}
          onUndo={() => {
            put(removed, true)
            setRemoved(null)
          }}
        />
      ) : null}
    </div>
  )
}

/** The small in-phone page dots (the DOM twin of native `PageDots`): a pill, the current page a wide dash. */
function PageDots({
  landscape,
  total,
  page,
  onPage,
}: {
  landscape: boolean
  total: number
  page: number
  onPage: (page: number) => void
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: landscape ? 'column' : 'row',
        gap: 6,
        padding: landscape ? '12px 0' : '0 12px',
        [landscape ? 'width' : 'height']: 28,
        borderRadius: 14,
        background: 'var(--vsl-s1)',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {Array.from({ length: total }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Page ${i + 1}`}
          aria-current={i === page || undefined}
          onClick={() => onPage(i)}
          style={{
            width: landscape ? 6 : i === page ? 20 : 6,
            height: landscape ? (i === page ? 20 : 6) : 6,
            borderRadius: 3,
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            background: i === page ? 'var(--vsl-on)' : 'var(--vsl-on-var)',
            opacity: i === page ? 1 : 0.5,
          }}
        />
      ))}
    </div>
  )
}
