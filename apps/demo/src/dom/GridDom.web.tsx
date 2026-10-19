import { useEffect, useRef, useState } from 'react'
import { type Theme, TileStateContext } from '@lazarus-ui/native'
import { contentPages, GridCanvas, PageStrip, resolveAndFit, UNDO_MS, UndoBar } from '@lazarus-ui/web'
import { DASH, type DemoItem, SIZES } from '../data'
import { DemoTile } from '../DemoTile'

const COLS = 4
const ROWS = 8

/** The same dashboard on the DOM grid: always editable. Click selects (pads → arrows resize one cell), press-and-
 * hold or drag moves, holding a dragged tile past the frame's side flips the page, Ctrl/⌘-click activates. */
export function GridDom({ t }: { t: Theme }) {
  const [items, setItems] = useState<DemoItem[]>(DASH)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [removed, setRemoved] = useState<DemoItem | null>(null)
  const [tapped, setTapped] = useState<string | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const pages = contentPages(items, ROWS)

  useEffect(() => {
    if (!removed) return
    const id = setTimeout(() => setRemoved(null), UNDO_MS)
    return () => clearTimeout(id)
  }, [removed])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <span
        style={{
          font: '400 12px var(--font-mono)',
          color: 'var(--on-var)',
          height: 40,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        {tapped
          ? `activated “${tapped}”`
          : 'click selects · drag moves · hold past the frame edge flips · ⌘/Ctrl-click activates'}
      </span>
      <div
        ref={frame}
        style={{ padding: 16, borderRadius: 36, background: 'var(--bg)', border: '8px solid var(--s3)' }}
      >
        <GridCanvas
          items={items}
          onChange={setItems}
          cell={64}
          cols={COLS}
          rows={ROWS}
          page={page}
          onPageChange={setPage}
          maxPage={pages}
          allowedSizes={(it) => SIZES[it.kind]}
          selectedKey={selected}
          onSelect={setSelected}
          onActivate={(it) => setTapped(it.label)}
          onRemove={(key) => {
            setRemoved(items.find((w) => w.key === key) ?? null)
            setItems((prev) => prev.filter((w) => w.key !== key))
            setSelected(null)
          }}
          flipZone={() => frame.current}
          renderTile={(it, s) => (
            <TileStateContext.Provider value={{ hover: s.hover }}>
              <DemoTile t={t} item={it} width={s.width} height={s.height} />
            </TileStateContext.Provider>
          )}
        />
      </div>
      <div
        style={{
          display: 'flex',
          gap: 6,
          padding: '0 10px',
          height: 28,
          borderRadius: 14,
          background: 'var(--s2)',
          alignItems: 'center',
        }}
      >
        {Array.from({ length: Math.max(pages, page + 1) }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setPage(i)}
            style={{
              width: i === page ? 20 : 6,
              height: 6,
              borderRadius: 3,
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              background: i === page ? 'var(--on)' : 'var(--on-var)',
            }}
          />
        ))}
      </div>
      {/* the big page selector (canon PC - Home) under the small in-phone dots */}
      <PageStrip pages={Math.max(pages, page + 1)} page={page} onPage={setPage} />
      {removed ? (
        <UndoBar
          label={`${removed.label} removed`}
          onUndo={() => {
            setItems((prev) => resolveAndFit(removed, { x: removed.x, y: removed.y }, prev, COLS, ROWS))
            setRemoved(null)
          }}
        />
      ) : null}
    </div>
  )
}
