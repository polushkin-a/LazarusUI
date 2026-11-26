import { type Frame, type TileNode, themeCssVars } from '@lazarus-ui/core'
import { useMemo, useRef } from 'react'
import { Platform, Pressable, Text, View, type ViewInstance, type ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Svg, { Path } from 'react-native-svg'
import { Icon } from '../icons/Icon'
import { FONT, type Theme } from '../theme'
import { Tile } from './Tile'
import type { WidgetBox } from './tiles/helpers'

// The tile-sizing renderer (Lazarus docs/design/TILE_SIZING.md §2 «Движок»): draws a core `frameTile` result — the
// nodes in their design box, scaled by `s` from the top-left corner — on the tile surface with the cell's radius.
// Nodes with a `hit` become touch zones: `tap:<id>` a press, `fader:<id>` a drag (0–1 along the fader).

export interface SizedTileProps {
  t: Theme
  box: WidgetBox
  frame: Frame
  onTap?: (id: string) => void
  /** A fader moved: its id and the value 0–1 under the finger. */
  onFader?: (id: string, v: number) => void
  tint?: string
}

const VAR = /var\(--([\w-]+)\)/g
/** A node colour: theme tokens resolved, gradients split into a fill + (native) background image. */
function usePaint(t: Theme) {
  const vars = useMemo(() => themeCssVars(t) as Record<string, string>, [t])
  return (p: string) => p.replace(VAR, (_, n: string) => vars[`--${n}`] ?? 'transparent')
}
function fillStyle(p: string): ViewStyle {
  if (!p.startsWith('linear-gradient')) return { backgroundColor: p }
  const first = p.match(/(#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))/i)?.[0] ?? 'transparent'
  return {
    backgroundColor: first,
    ...(Platform.OS === 'web' ? { backgroundImage: p } : { experimental_backgroundImage: p }),
  } as ViewStyle
}

const font = (mono: boolean, fw: number) =>
  mono ? (fw >= 700 ? FONT.monoBold : FONT.monoReg) : fw >= 700 ? FONT.uiBold : fw >= 600 ? FONT.uiMed : FONT.ui

function Node({ n, paint }: { n: TileNode; paint: (p: string) => string }) {
  const at = { position: 'absolute' as const, left: n.x, top: n.y, width: n.w, height: n.h, opacity: n.op }
  if (n.k === 'r') {
    const r = n.rad
    const rad: ViewStyle =
      typeof r === 'number'
        ? { borderRadius: r }
        : {
            borderTopLeftRadius: r[0],
            borderTopRightRadius: r[1],
            borderBottomRightRadius: r[2],
            borderBottomLeftRadius: r[3],
          }
    return (
      <View
        pointerEvents="none"
        style={[at, rad, fillStyle(paint(n.bg)), n.sh ? ({ boxShadow: paint(n.sh) } as ViewStyle) : null]}
      />
    )
  }
  if (n.k === 'i')
    return (
      <View pointerEvents="none" style={[at, { alignItems: 'center', justifyContent: 'center' }]}>
        <Icon name={n.g} size={n.w} color={paint(n.c)} />
      </View>
    )
  if (n.k === 't')
    return (
      <View
        pointerEvents="none"
        style={[
          at,
          {
            flexDirection: 'row',
            alignItems: n.ai,
            justifyContent: n.ta === 'right' ? 'flex-end' : n.ta === 'center' ? 'center' : 'flex-start',
          },
        ]}
      >
        <Text
          numberOfLines={n.lc}
          ellipsizeMode="tail"
          style={{
            maxWidth: '100%',
            fontFamily: font(n.mono, n.fw),
            fontWeight: String(n.fw) as '400',
            fontSize: n.fs,
            letterSpacing: n.ls * n.fs,
            lineHeight: n.lh * n.fs,
            color: paint(n.c),
            textAlign: n.ta,
          }}
        >
          {n.txt}
        </Text>
      </View>
    )
  return null // paths are drawn together in one Svg
}

/** A fader zone: press and drag anywhere on it; the value follows the finger (start = 0, end = 1). */
function FaderZone({ n, id, onFader }: { n: TileNode; id: string; onFader: (id: string, v: number) => void }) {
  const ref = useRef<ViewInstance>(null)
  const rect = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const vertical = n.h > n.w
  const send = (ax: number, ay: number) => {
    const r = rect.current
    if (!r || r.w <= 0 || r.h <= 0) return
    const v = vertical ? 1 - (ay - r.y) / r.h : (ax - r.x) / r.w
    onFader(id, Math.max(0, Math.min(1, v)))
  }
  const pan = Gesture.Pan()
    .minDistance(0)
    .shouldCancelWhenOutside(false)
    .runOnJS(true)
    .onBegin((e) => {
      // Measured on screen, so the zone's scale and the canvas's own CSS scale are both in it.
      ref.current?.measureInWindow((x, y, w, h) => {
        rect.current = { x, y, w, h }
        send(e.absoluteX, e.absoluteY)
      })
    })
    .onUpdate((e) => send(e.absoluteX, e.absoluteY))
  return (
    <GestureDetector gesture={pan}>
      <View
        ref={ref}
        accessibilityRole="adjustable"
        style={{ position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h }}
      />
    </GestureDetector>
  )
}

export function SizedTile({ t, box, frame, onTap, onFader, tint }: SizedTileProps) {
  const paint = usePaint(t)
  const paths = frame.nodes.filter((n) => n.k === 'p')
  const zones = frame.nodes.filter((n) => n.hit)
  return (
    <Tile t={t} tint={tint} style={[box, { borderRadius: frame.radius }]}>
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
        {frame.nodes.map((n, i) => (
          <Node key={i} n={n} paint={paint} />
        ))}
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
          if (kind === 'fader' && onFader) return <FaderZone key={`z${i}`} n={n} id={id} onFader={onFader} />
          if (kind === 'tap' && onTap)
            return (
              <Pressable
                key={`z${i}`}
                accessibilityRole="button"
                accessibilityLabel={id}
                onPress={() => onTap(id)}
                style={{ position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h }}
              />
            )
          return null
        })}
      </View>
    </Tile>
  )
}
