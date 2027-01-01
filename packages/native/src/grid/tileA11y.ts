// The tile grid without gestures — a screen reader's actions (TalkBack and VoiceOver menus) and a hardware keyboard:
// - editing, a tile is one button: activate selects it; the actions move it a cell or a page, resize it a cell, turn
//   it and remove it. Each commits through the grid's `onCommit`, under its rules, and says where the tile is now;
// - in view mode a tile that takes taps is a button too: activate taps it, and the long press and double tap are
//   actions.
// Keys: Enter activates; editing, arrows move, Page Up / Page Down change page, Shift + arrows resize, R turns,
// Delete removes. Geometry is @unspoken/vessel-ui-core, as for the gestures.
import { type AccessibilityActionEvent, AccessibilityInfo, type ViewProps } from 'react-native'
import {
  type Box,
  type CollisionRules,
  type Edge,
  type Labels,
  type MoveDir,
  movePage,
  moveStep,
  resizeStep,
  rotateStep,
  sizeLabel,
} from '@unspoken/vessel-ui-core'
import { a11yProps } from '../controls/base'
import type { GridItem } from './types'

/** One thing a tile does without a gesture: a screen-reader action. `activate` is the reader's own double tap. */
type Action =
  | 'activate'
  | keyof Pick<
      Labels['grid'],
      | 'moveLeft'
      | 'moveRight'
      | 'moveUp'
      | 'moveDown'
      | 'nextPage'
      | 'previousPage'
      | 'wider'
      | 'narrower'
      | 'taller'
      | 'shorter'
      | 'rotate'
      | 'remove'
      | 'longPress'
      | 'doubleTap'
    >

const MOVES: Partial<Record<Action, MoveDir>> = {
  moveLeft: 'left',
  moveRight: 'right',
  moveUp: 'up',
  moveDown: 'down',
}
// The edges a resize tries, in order: the right / bottom one, else (it's against the grid's edge) the other.
const SIZES: Partial<Record<Action, [Edge[], 1 | -1]>> = {
  wider: [['e', 'w'], 1],
  narrower: [['e'], -1],
  taller: [['s', 'n'], 1],
  shorter: [['s'], -1],
}
const KEYS: Record<string, Action> = {
  ArrowLeft: 'moveLeft',
  ArrowRight: 'moveRight',
  ArrowUp: 'moveUp',
  ArrowDown: 'moveDown',
  PageDown: 'nextPage',
  PageUp: 'previousPage',
  r: 'rotate',
  R: 'rotate',
  Delete: 'remove',
  Backspace: 'remove',
}
const SHIFT_KEYS: Record<string, Action> = {
  ArrowRight: 'wider',
  ArrowLeft: 'narrower',
  ArrowDown: 'taller',
  ArrowUp: 'shorter',
  R: 'rotate',
}

export interface TileA11yOptions<T extends GridItem> {
  item: T
  /** The layout and the grid's rules as they are when an action runs. */
  layout: () => { items: T[]; rules?: CollisionRules<T> }
  cols: number
  rows: number
  editing: boolean
  /** An edit is in flight: the tile keeps its name and focus, and does nothing. */
  busy?: boolean
  selected: boolean
  allowed: [number, number][]
  canRotate: boolean
  /** The box when the grid's rules allow a resize or turn to it, else null. */
  ruled: (box: Box | null) => Box | null
  onSelect: () => void
  /** View mode: what a tap, a long press and a double tap do; leave out what the tile doesn't take. */
  onTap?: () => void
  onLongPress?: () => void
  onDoubleTap?: () => void
  /** Commit a move, resize or turn; false when the owner refused it. */
  onCommit: (box: Box) => unknown
  onRemove?: () => void
  goToPage: (page: number) => void
  labels: Labels['grid']
}

/** The accessibility and keyboard props of a tile's content, or none for a tile that only shows something. */
export function tileA11y<T extends GridItem>(o: TileA11yOptions<T>): ViewProps {
  const { item, cols, rows, editing, labels } = o
  if (!editing && !o.onTap) return {}

  const say = (text: string) => AccessibilityInfo.announceForAccessibility(text)
  const place = (b: Box) => labels.at(b.x + 1, (b.y % rows) + 1, Math.floor(b.y / rows) + 1)
  const commit = (box: Box | null, done: (b: Box) => string) => {
    const ok = !!box && o.onCommit(box) !== false
    say(ok ? done(box) : labels.noRoom)
    return ok
  }
  const run = (a: Action) => {
    if (o.busy) return
    const { items, rules } = o.layout()
    const others = items.filter((i) => i.key !== item.key)
    const move = MOVES[a]
    const size = SIZES[a]
    if (a === 'activate') (editing ? o.onSelect : o.onTap)?.()
    else if (a === 'longPress') o.onLongPress?.()
    else if (a === 'doubleTap') o.onDoubleTap?.()
    else if (a === 'remove') o.onRemove?.()
    else if (move) commit(moveStep(items, item.key, move, cols, rows, rules), place)
    else if (size) {
      const [edges, dir] = size
      const step = (e: Edge) => o.ruled(resizeStep(item, e, dir, o.allowed, others, cols, rows))
      commit(edges.map(step).find(Boolean) ?? null, (b) => sizeLabel(b.w, b.h))
    } else if (a === 'rotate')
      commit(o.ruled(rotateStep(item, o.allowed, others, cols, rows)), (b) => sizeLabel(b.w, b.h))
    else {
      const to = movePage(items, item.key, a === 'nextPage' ? 1 : -1, cols, rows, rules)
      // follow the tile to its new page, so the reader stays on it
      if (commit(to, place) && to) o.goToPage(Math.floor(to.y / rows))
    }
  }

  const has = (axis: 0 | 1) => new Set(o.allowed.map((s) => s[axis])).size > 1
  const actions: Action[] = !editing
    ? [
        'activate',
        ...(o.onLongPress ? (['longPress'] as const) : []),
        ...(o.onDoubleTap ? (['doubleTap'] as const) : []),
      ]
    : item.locked
      ? ['activate']
      : [
          'activate',
          'moveLeft',
          'moveRight',
          'moveUp',
          'moveDown',
          'nextPage',
          'previousPage',
          ...(has(0) ? (['wider', 'narrower'] as const) : []),
          ...(has(1) ? (['taller', 'shorter'] as const) : []),
          ...(o.canRotate ? (['rotate'] as const) : []),
          ...(o.onRemove ? (['remove'] as const) : []),
        ]
  return {
    // In view mode the name is the tile's own text; editing, what it is and its size.
    ...a11yProps({
      accessible: true,
      label: editing ? labels.tile(item.name ?? item.key, sizeLabel(item.w, item.h)) : undefined,
      state: editing ? { selected: o.selected } : undefined,
    }),
    tabIndex: 0,
    accessibilityActions: actions.map((name) => (name === 'activate' ? { name } : { name, label: labels[name] })),
    onAccessibilityAction: (e: AccessibilityActionEvent) => {
      const a = e.nativeEvent.actionName as Action
      if (actions.includes(a)) run(a)
    },
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return // keys inside the tile are its own controls'
      const { key, shiftKey, altKey, ctrlKey, metaKey, repeat } = e.nativeEvent
      if (altKey || ctrlKey || metaKey) return
      const a = key === 'Enter' || key === ' ' ? 'activate' : (shiftKey ? SHIFT_KEYS : KEYS)[key]
      if (!a || !actions.includes(a)) return
      e.preventDefault()
      // Held down, these would act again and again: turn after turn, tile after tile removed.
      if (repeat && (a === 'activate' || a === 'remove' || a === 'rotate')) return
      run(a)
    },
  }
}
