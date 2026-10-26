import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { type Box, FONT, PageStrip, resolveAndFit, type Theme, UNDO_MS, UndoBar } from '@lazarus-ui/native'
import { EdgeCue, GridView, PageDots, usePager } from '@lazarus-ui/native/grid'
import { DASH, type DemoItem, SIZES } from '../data'
import { DemoTile } from '../DemoTile'

const CELL = 64
const COLS = 4
const ROWS = 8
const GAP = 16
const span = (n: number) => n * CELL + (n - 1) * GAP

/** A phone-sized React Native dashboard: view mode swipes pages and taps tiles; edit mode (long-press empty space
 * or the button) wiggles, drags (long-press a tile, hold it at the screen edge to flip), and resizes from pads. */
export function GridNative({ t }: { t: Theme }) {
  const [items, setItems] = useState<DemoItem[]>(DASH)
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [removed, setRemoved] = useState<DemoItem | null>(null)
  const [tapped, setTapped] = useState<string | null>(null)
  // The "phone" frame below is the visible window: pages swipe in from its edge.
  const pager = usePager({ items, rows: ROWS, stride: span(COLS) + 2 * 16, landscape: false, editing })

  useEffect(() => {
    if (!removed) return
    const id = setTimeout(() => setRemoved(null), UNDO_MS)
    return () => clearTimeout(id)
  }, [removed])

  const commit = (key: string, box: Box) =>
    setItems((prev) => {
      const cur = prev.find((w) => w.key === key)
      if (!cur) return prev
      return resolveAndFit(
        { ...cur, ...box },
        { x: cur.x, y: cur.y },
        prev.filter((w) => w.key !== key),
        COLS,
        ROWS,
      )
    })

  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Pressable
          onPress={() => {
            setEditing(!editing)
            setSelected(null)
          }}
          style={{
            height: 40,
            paddingHorizontal: 18,
            borderRadius: 20,
            justifyContent: 'center',
            backgroundColor: editing ? t.primary : t.s2,
          }}
        >
          <Text style={{ fontFamily: FONT.uiBold, fontSize: 14, color: editing ? t.onPrimary : t.on }}>
            {editing ? 'Done' : 'Edit'}
          </Text>
        </Pressable>
        <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.onVar }}>
          {editing
            ? 'long-press a tile to drag · tap to select'
            : tapped
              ? `tapped “${tapped}”`
              : 'swipe pages · long-press empty space'}
        </Text>
      </View>

      {/* The "phone": a frame holding the grid, the edge cue over it, and the page dots below. */}
      <View
        style={{
          padding: 16,
          borderRadius: 36,
          backgroundColor: t.bg,
          borderWidth: 8,
          borderColor: t.s3,
          overflow: 'hidden',
        }}
      >
        <EdgeCue t={t} pager={pager} />
        <GridView
          t={t}
          items={items}
          pager={pager}
          cols={COLS}
          rows={ROWS}
          cell={CELL}
          gap={GAP}
          editing={editing}
          selectedKey={selected}
          onSelect={setSelected}
          allowedSizes={(it) => SIZES[it.kind]}
          onCommit={commit}
          onRemove={(key) => {
            setRemoved(items.find((w) => w.key === key) ?? null)
            setItems((prev) => prev.filter((w) => w.key !== key))
            setSelected(null)
          }}
          onActivate={(it, hold) => setTapped(`${it.label}${hold ? ' (hold)' : ''}`)}
          onLongPressEmpty={() => setEditing(true)}
          renderTile={(it, size) => <DemoTile t={t} item={it} width={size.width} height={size.height} />}
        />
      </View>
      <PageDots t={t} totalPages={pager.totalPages} page={pager.page} goToPage={pager.goToPage} />
      {/* the big page selector (canon PC - Home) under the small in-phone dots */}
      <PageStrip t={t} pages={pager.totalPages} page={pager.page} onPage={pager.goToPage} />

      {removed ? (
        <UndoBar
          t={t}
          label={`${removed.label} removed`}
          onUndo={() => {
            setItems((prev) => resolveAndFit(removed, { x: removed.x, y: removed.y }, prev, COLS, ROWS))
            setRemoved(null)
          }}
        />
      ) : null}
    </View>
  )
}
