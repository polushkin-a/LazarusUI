import { useEffect, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import {
  type Box,
  Button,
  FONT,
  IconButton,
  PageStrip,
  previewMove,
  type Theme,
  UNDO_MS,
  UndoBar,
} from '@unspoken/vessel-ui-native'
import { EdgeCue, GridView, PageDots, usePager } from '@unspoken/vessel-ui-native/grid'
import { type DemoItem, SIZES } from '../data'
import { DemoTile } from '../DemoTile'
import { demoDims, demoRules, type GridSettings, newTile, place, useDemoLayout } from '../gridDemo'

const FRAME_PAD = 16

/** A phone-sized React Native board: view mode swipes pages and taps tiles; edit mode (long-press empty space
 * or the button) wiggles, drags (long-press a tile, hold it at the screen edge to flip), and resizes from pads.
 * The page's controls set the phone's orientation, the cell size and the collision rules. */
export function GridNative({ t, s }: { t: Theme; s: GridSettings }) {
  const { cols, rows, cell, gap, width, height } = demoDims(s)
  const rules = useMemo(() => demoRules(s), [s])
  const [items, setItems] = useDemoLayout(cols, rows)
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [removed, setRemoved] = useState<DemoItem | null>(null)
  const [note, setNote] = useState<string | null>(null)
  // The "phone" frame below is the visible window: pages swipe in from its edge (from below in landscape).
  const pager = usePager({
    items,
    rows,
    stride: (s.landscape ? height : width) + 2 * FRAME_PAD,
    landscape: s.landscape,
    editing,
  })

  useEffect(() => {
    if (!removed) return
    const id = setTimeout(() => setRemoved(null), UNDO_MS)
    return () => clearTimeout(id)
  }, [removed])

  // Commit exactly what the drop previewed, under the same rules; a refused one returns false → the tile glides back.
  const commit = (key: string, box: Box) => {
    const { layout, valid } = previewMove(items, key, box, cols, rows, rules)
    if (!valid) {
      setNote('no room there under these rules')
      return false
    }
    setItems(layout)
    setNote(null)
    return true
  }
  const put = (item: DemoItem, keepSpot: boolean) => {
    const next = place(item, items, pager.page, cols, rows, rules, keepSpot)
    if (next) {
      setItems(next)
      // show where it landed (a full page — or a rule — can send it further on)
      const landed = next.find((w) => w.key === item.key)
      if (landed) pager.goToPage(Math.floor(landed.y / rows))
    }
    setNote(next ? null : 'no room the rules allow')
    return !!next
  }

  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Button
          t={t}
          variant={editing ? 'filled' : 'tonal'}
          onClick={() => {
            setEditing(!editing)
            setSelected(null)
          }}
        >
          {editing ? 'Done' : 'Edit'}
        </Button>
        <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.onVar, flexShrink: 1 }}>
          {note ??
            (editing ? 'long-press a tile to drag · tap to select' : 'swipe pages · long-press empty space to edit')}
        </Text>
      </View>

      <View style={{ flexDirection: s.landscape ? 'row' : 'column', alignItems: 'center', gap: 12 }}>
        {/* The "phone": a frame holding the grid, the edge cue over it, and the page dots beside it. */}
        <View
          style={{
            padding: FRAME_PAD,
            borderRadius: 36,
            backgroundColor: t.bg,
            borderWidth: 8,
            borderColor: t.s3,
            overflow: 'hidden',
          }}
        >
          <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
            <EdgeCue t={t} pager={pager} />
            <GridView
              t={t}
              items={items}
              pager={pager}
              cols={cols}
              rows={rows}
              cell={cell}
              gap={gap}
              rules={rules}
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
              onActivate={(it, hold) => setNote(`tapped “${it.label}”${hold ? ' (hold)' : ''}`)}
              onLongPressEmpty={() => setEditing(true)}
              labels={{ tile: (key, size) => `${items.find((w) => w.key === key)?.label ?? key}, ${size}` }}
              renderTile={(it, size) => <DemoTile t={t} item={it} width={size.width} height={size.height} />}
            />
          </View>
        </View>
        <PageDots
          t={t}
          count={pager.totalPages}
          page={pager.page}
          onPageChange={pager.goToPage}
          landscape={s.landscape}
        />
      </View>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <IconButton
          t={t}
          icon="chevron_left"
          size={40}
          title="Previous page"
          disabled={pager.page === 0}
          onClick={() => pager.goToPage(pager.page - 1)}
        />
        <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.on, minWidth: 92, textAlign: 'center' }}>
          {`Page ${pager.page + 1} of ${pager.totalPages}`}
        </Text>
        <IconButton
          t={t}
          icon="chevron_right"
          size={40}
          title="Next page"
          disabled={pager.page >= pager.totalPages - 1}
          onClick={() => pager.goToPage(pager.page + 1)}
        />
        <Button t={t} variant="tonal" icon="add" onClick={() => put(newTile(items), false)}>
          Add tile
        </Button>
      </View>
      {/* the big page selector: cards per page, plus one that opens an empty page */}
      <PageStrip
        t={t}
        count={pager.totalPages}
        page={pager.page}
        onPageChange={pager.goToPage}
        onAdd={() => pager.goToPage(pager.totalPages)}
      />

      {removed ? (
        <UndoBar
          t={t}
          label={`${removed.label} removed`}
          onUndo={() => {
            put(removed, true)
            setRemoved(null)
          }}
        />
      ) : null}
    </View>
  )
}
