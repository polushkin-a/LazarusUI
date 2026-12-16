import { huePaint, themeCssVars } from '@lazarus-ui/core'
import type { Frame, TileNode } from '../engine'
import { type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, View, type ViewStyle } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import type { Theme } from '@lazarus-ui/native'
import { FlowThemeContext, FlowView } from './FlowView'
import { Node, type Press } from './sizedNodes'
import { FaderZone, SeekZone, WEB, within, type ZoneValue } from './sizedZones'
import { useTileText } from './text'
import { Tile, TileStateContext } from '@lazarus-ui/native'
import type { WidgetBox } from './tiles/helpers'

// The tile-sizing renderer: draws a core `frameTile` result — the
// nodes in their design box, scaled by `s` from the top-left corner — on the tile surface with the cell's radius.
// Nodes with a `hit` become touch zones: `tap:<id>` a press, `fader:<id>` a drag (0–1 along the fader), `seek:<id>`
// a tap at a point (0–1 along the zone: a track's position). A pressed button reacts as the canon's do (the old
// CtrlBtn): what it holds shrinks to .9 and its corners square off, a bare one dims; a big zone (a whole tile, a cover)
// and a hovered one (PC) get a state layer instead.

export interface SizedTileProps {
  t: Theme
  box: WidgetBox
  frame: Frame
  onTap?: (id: string) => void
  /** A long press on a tap zone (Wave Link: a channel's icon opens its sheet). */
  onHold?: (id: string) => void
  /** What a screen reader calls a zone (a member's name), by its id; default the words drawn inside it, else a player
   * button's glyph word. */
  labels?: Record<string, string>
  /** What a screen reader reads a fader / seek zone at, by its id (a fader's level defaults to its own). */
  values?: Record<string, ZoneValue>
  /** A fader moved: its id and the value 0–1 under the finger. */
  onFader?: (id: string, v: number) => void
  /** A seek zone tapped: its id and the point 0–1 along it. */
  onSeek?: (id: string, v: number) => void
  /** A Wave Link fader part moved (its id, the new stepped value) / crossed a step. */
  onSet?: (id: string, v: number) => void
  onStep?: (strength: 1 | 2) => void
  tint?: string
  /** Drawn behind the nodes (a weather scene). */
  under?: ReactNode
  /** Drawn over them, unscaled (a state: refreshing, stale). */
  children?: ReactNode
}

/** A radius that eases (web). */
const MORPH = { transition: 'border-radius 360ms var(--sp-fast, ease)' } as ViewStyle

const VAR = /var\(--([\w-]+)\)/g
/** A node colour: theme tokens resolved, gradients split into a fill + (native) background image. */
function usePaint(t: Theme) {
  const vars = useMemo(() => themeCssVars(t) as Record<string, string>, [t])
  return (p: string) =>
    p.replace(VAR, (_, n: string) => {
      // An item's own hue (`--hue-<h>-<part>`) resolves for this theme; the rest are theme tokens.
      const h = n.match(/^hue-(\d+)-(.+)$/)
      return h ? huePaint(t, Number(h[1]), h[2]) : (vars[`--${n}`] ?? 'transparent')
    })
}

export function SizedTile({
  t,
  box,
  frame,
  onTap: tileTap,
  onHold,
  onFader,
  onSeek,
  onSet,
  onStep,
  tint,
  labels,
  values,
  under,
  children,
}: SizedTileProps) {
  const paint = usePaint(t)
  const words = useTileText()
  const [down, setDown] = useState<TileNode | null>(null)
  const { editing, onFix, onBlocked, marquee = true } = useContext(TileStateContext)
  const isBlocked = frame.id === 'blocked'
  useEffect(() => onBlocked?.(isBlocked), [isBlocked, onBlocked])
  // Gone, it isn't blocked any more (a host counting blocked tiles drops it). On unmount only: a host passing a new
  // `report(key)` each render must not see false / true every render.
  const last = useRef({ isBlocked, onBlocked })
  last.current = { isBlocked, onBlocked }
  useEffect(
    () => () => {
      if (last.current.isBlocked) last.current.onBlocked?.(false)
    },
    [],
  )
  // A blocked tile in Edit Mode shows its fixes and answers them itself.
  const fixing = frame.id === 'blocked' && editing && frame.editNodes
  const nodes = fixing ? (frame.editNodes as TileNode[]) : frame.nodes
  const onTap = fixing
    ? (id: string) =>
        id === 'bigger-tile'
          ? frame.need && onFix?.({ tile: frame.need })
          : id === 'bigger-cells' && frame.minCell && onFix?.({ cell: frame.minCell })
    : tileTap
  const paths = nodes.filter((n) => n.k === 'p')
  // A flow group answers its own zones.
  const zones = nodes.filter((n) => n.hit && n.k !== 'g')
  // A button (a zone up to a quarter of the tile) shrinks what it holds; a bigger one gets the state layer.
  const small = (z: TileNode) => z.w * z.h <= frame.dw * frame.dh * 0.25
  const held = down && small(down) ? down : null
  const pressOf = (n: TileNode): Press | undefined =>
    held && within(n, held) ? { dim: held.k === 'r' && held.bg === 'transparent', plate: n === held } : undefined
  const layer = (z: TileNode, pressed: boolean, hovered: boolean): ViewStyle | null =>
    (pressed && !small(z)) || hovered
      ? {
          backgroundColor: paint('var(--on)'),
          opacity: pressed ? 0.1 : 0.06,
          borderRadius: z.k === 'r' && typeof z.rad === 'number' ? z.rad : 0,
        }
      : null
  /** A zone's name: the caller's, else the engine's own zones' words (a pager's dots, the blocked tile's fixes), else
   * the words drawn inside it, else a player glyph's word inside it. */
  const nameOf = (z: TileNode, id: string): string | undefined => {
    const own: Record<string, string> = {
      page: words.nextPage,
      'bigger-tile': words.biggerTile,
      'bigger-cells': words.biggerCells,
    }
    if (labels?.[id] || own[id]) return labels?.[id] || own[id]
    const inside = nodes.filter((n) => n !== z && within(n, z))
    const said = inside
      .map((n) => (n.k === 't' ? n.txt.trim() : ''))
      .filter(Boolean)
      .join(' ')
    if (said) return said
    const ctrl = words.ctrl as Record<string, string>
    for (const n of inside) if (n.k === 'i' && ctrl[n.g]) return ctrl[n.g]
    return undefined
  }
  const shell = frame.shell
  const whole = shell?.tap && onTap ? shell.tap : null
  return (
    <Tile
      t={t}
      tint={tint ?? (shell?.tint ? paint(shell.tint) : undefined)}
      alert={shell?.alert}
      onPress={whole ? () => onTap?.(whole) : undefined}
      label={whole ? shell?.lbl : undefined}
      style={[box, { borderRadius: shell?.rad ?? frame.radius }, shell?.morph && WEB ? MORPH : null]}
    >
      {under}
      <FlowThemeContext.Provider value={t}>
        <View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: frame.dw,
            height: frame.dh,
            transformOrigin: 'top left',
            transform: [{ scale: frame.s }],
          }}
        >
          {nodes.map((n, i) =>
            n.k === 'g' ? (
              <FlowView
                key={i}
                top
                n={n}
                paint={paint}
                height={frame.dh}
                onTap={onTap}
                onHold={onHold}
                onFader={onFader}
                onSeek={onSeek}
                onSet={onSet}
                onStep={onStep}
              />
            ) : (
              <Node key={i} n={n} paint={paint} marquee={marquee} press={pressOf(n)} />
            ),
          )}
          {paths.length ? (
            <Svg
              pointerEvents="none"
              width={frame.dw}
              height={frame.dh}
              viewBox={`0 0 ${frame.dw} ${frame.dh}`}
              style={{ position: 'absolute', left: 0, top: 0 }}
            >
              {paths.map((n, i) =>
                n.k === 'p' ? (
                  <Path
                    key={i}
                    d={n.d}
                    stroke={paint(n.st)}
                    strokeWidth={n.sw}
                    strokeOpacity={n.op}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ) : null,
              )}
            </Svg>
          ) : null}
          {zones.map((n, i) => {
            const [kind, id] = (n.hit as string).split(':')
            if (kind === 'fader' && onFader)
              return (
                <FaderZone key={`z${i}`} n={n} id={id} label={nameOf(n, id)} value={values?.[id]} onFader={onFader} />
              )
            if (kind === 'seek' && onSeek)
              return <SeekZone key={`z${i}`} n={n} id={id} label={nameOf(n, id)} value={values?.[id]} onSeek={onSeek} />
            if (kind === 'tap' && onTap)
              return (
                <Pressable
                  key={`z${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={nameOf(n, id)}
                  onPress={() => onTap(id)}
                  onPressIn={() => setDown(n)}
                  onPressOut={() => setDown(null)}
                  onLongPress={onHold ? () => onHold(id) : undefined}
                  style={(st) => [
                    { position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h },
                    WEB ? ({ cursor: 'pointer' } as object) : null,
                    // RN Web reports `hovered` too.
                    layer(n, st.pressed, !!(st as { hovered?: boolean }).hovered),
                  ]}
                />
              )
            return null
          })}
        </View>
      </FlowThemeContext.Provider>
      {children}
    </Tile>
  )
}
