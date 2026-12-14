// A read-only in-tile feed (canon isFeed): notifications / messages, newest first, with an "N new" pill. While its
// source isn't authorized the tile is a tap-to-authorize state.
import { BX, G, IC, root, X } from '../tileSizing/flow'
import type { TileNode } from '../tileSizing/nodes'
import type { FlowNode } from '../tileSizing/flow'
import type { TileText } from '../text'
import { widget } from './kit'

export interface FeedItem {
  title?: string
  /** The author alone, when known: drawn bold, with the rest of the title quiet ("Kira in #clips"). */
  name?: string | null
  body?: string
  /** Avatar image URI; an initial is drawn without one. */
  icon?: string | null
  /** Epoch ms: shown as a short age ("5m"). */
  at?: number
}

export interface FeedData {
  /** Newest first. */
  items?: FeedItem[]
  /** Items since the tile was last tapped: the header's "N new" pill. */
  unread?: number
  /** The source isn't authorized yet: the tap-to-authorize state instead of items. */
  needsAuth?: boolean
  /** The header (default: the dictionary's `feedTitle`). */
  title?: string
  /** The authorize state's line (default: the dictionary's `feedAuth`). */
  authTitle?: string
  /** Now, epoch ms: the items' ages count from it. */
  now?: number
}

/** Short relative age: "now", "5m", "2h", "3d" (the words from the dictionary). */
export function ago(tx: TileText, at: number | undefined, now: number): string {
  if (!at) return ''
  const sec = Math.max(0, Math.round((now - at) / 1000))
  if (sec < 60) return tx.agoNow
  if (sec < 3600) return tx.agoMin(Math.floor(sec / 60))
  if (sec < 86400) return tx.agoHour(Math.floor(sec / 3600))
  return tx.agoDay(Math.floor(sec / 86400))
}

/** A stable hue from an id: a face's colour when there's no photo. */
export function hueOf(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return h % 360
}

/** A round face: the photo, else a gradient in the name's hue with its initial. */
export function face(id: string, name: string, size: number, img?: string | null): FlowNode {
  const box = { width: size, height: size, borderRadius: size / 2, overflow: 'hidden' as const }
  if (img) return BX(box, { img })
  const h = hueOf(id)
  return G(
    { ...box, alignItems: 'center', justifyContent: 'center' },
    [X(name.slice(0, 1).toUpperCase(), { fs: size * 0.38, fw: 700, c: '#fff' })],
    {
      grad: { c: [`hsl(${h}, 58%, 58%)`, `hsl(${(h + 34) % 360}, 52%, 42%)`], s: [0.1, 0], e: [0.9, 1] },
    },
  )
}

function row(item: FeedItem, tx: TileText, now: number): FlowNode {
  const title = item.title || ''
  const name = item.name && title.startsWith(item.name) ? item.name : null
  const who = name ?? title
  return G({ height: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 }, [
    face(who, who, 30, item.icon),
    G({ flex: 1, minWidth: 0 }, [
      X(
        who,
        { ff: 'uiBold', fs: 13, fw: 700, c: 'var(--on)' },
        {
          lc: 1,
          sp: name ? [{ txt: title.slice(name.length), ink: { ff: 'uiMed', fw: 500, c: 'var(--on-var)' } }] : undefined,
        },
      ),
      item.body ? X(item.body, { ff: 'ui', fs: 12, c: 'var(--on-var)' }, { lc: 1 }) : null,
    ]),
    X(ago(tx, item.at, now), { ff: 'monoReg', fs: 11, c: 'var(--on-var)' }),
  ])
}

const bold = (fs: number, c: string) => ({ ff: 'uiBold', fs, fw: 700, c })

export function feedNodes(W: number, H: number, d: FeedData, tx: TileText): TileNode[] {
  const items = d.items ?? []
  const unread = d.needsAuth ? 0 : (d.unread ?? 0)
  const now = d.now ?? 0
  const header = G(
    {
      height: 34,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 12,
      borderRadius: 14,
      backgroundColor: 'var(--s2)',
    },
    [
      IC('notifications', 17, 'var(--on-var)'),
      // A long title gives way (one line, an ellipsis) before the pill does.
      X(d.title ?? tx.feedTitle, bold(13.5, 'var(--on)'), { lc: 1, css: { flexShrink: 1, minWidth: 0 } }),
      unread > 0
        ? G(
            {
              marginLeft: 'auto',
              flexShrink: 0,
              height: 20,
              paddingHorizontal: 8,
              borderRadius: 10,
              backgroundColor: 'var(--primary)',
              justifyContent: 'center',
            },
            [X(tx.feedNew(unread), bold(11.5, 'var(--on-primary)'))],
          )
        : null,
    ],
  )
  const body = d.needsAuth
    ? G({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }, [
        IC('notifications_off', 30, 'var(--on-var)'),
        X(d.authTitle ?? tx.feedAuth, { ...bold(14.5, 'var(--on)'), ta: 'center' }),
        G(
          {
            height: 40,
            paddingHorizontal: 16,
            borderRadius: 20,
            backgroundColor: 'var(--primary)',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
          },
          [IC('lock_open', 17, 'var(--on-primary)'), X(tx.feedAuthorize, bold(13.5, 'var(--on-primary)'))],
          { hit: 'tap:auth', lbl: tx.feedAuthorize },
        ),
      ])
    : items.length === 0
      ? G({ flex: 1, alignItems: 'center', justifyContent: 'center' }, [
          X(tx.feedEmpty, { ff: 'ui', fs: 12, c: 'var(--on-var)' }),
        ])
      : G(
          { flex: 1 },
          items.map((it) => row(it, tx, now)),
          { scroll: 'y' },
        )
  return [root(W, H, { padding: 10, gap: 2 }, [header, body])]
}

export const FEED_TILE = widget<FeedData>(
  'Feed',
  {},
  (W, H, d, c) => feedNodes(W, H, d, c.tx),
  (d) => (d.needsAuth ? {} : { tap: 'read' }),
)
