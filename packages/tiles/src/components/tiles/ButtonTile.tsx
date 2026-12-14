import { Image, Text, View } from 'react-native'
import { SvgXml } from 'react-native-svg'
import styled from 'styled-components/native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { Tile } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { TileCol } from './Widget.styles'

export interface ButtonTileProps {
  t: Theme
  box: WidgetBox
  /** Text/glyph colour of the plain text layout (defaults to --on). */
  color?: string
  /** User-set name; shown as a small caption alongside the content. */
  displayName?: string
  /** What the tile shows — see `ButtonTileData`. */
  data?: ButtonTileData
  /** A rendered face (data URI or URL). SVG data URIs are drawn with react-native-svg. Full-bleed unless
   * `data.imagePad`. */
  image?: string
  /** Fallback main line when `data.primary` is absent. */
  title?: string
  onPress?: () => void
}

/** Token family a button tile is drawn in. A 1×1 button FILLS with it (crit = an engaged danger toggle such
 * as Muted, critC = a destructive action such as Leave, ok); a 2×1 row tints its icon chip. `accent` is the
 * primary family, applied quietly: a --primary glyph on a button, a --pc chip on a row. `critGlyph`: only the
 * glyph turns --crit (canon Steam "Exit Steam"). */
/** `pc`: something that's on (an effect, gain lock, an output on that mix) — the whole tile on --pc. */
export type ButtonTone = 'crit' | 'critC' | 'critGlyph' | 'ok' | 'accent' | 'tertiary' | 'pc'

/** The label shape of a button tile. With an `icon` it's a button (1×1) or an icon-chip row (2×1+); a short
 * glyph + label (an emoji) is a button; otherwise a centred text tile. */
export interface ButtonTileData {
  /** Main line (may contain \n for a stacked layout the plugin chose), or a big glyph such as an emoji. */
  primary?: string
  secondary?: string
  fontSize?: number
  /** An icon name from the Lazarus UI set — the tile becomes a button (1×1) or an icon-chip row (2×1). */
  icon?: string
  /** For a pushed `image`: draw it inset like an app icon (the soundboard's custom emoji), not full-bleed. */
  imagePad?: boolean
  tone?: ButtonTone
  /** A corner badge — `lock`: the action needs an extra permission. */
  badge?: 'lock'
  /** Unconfigured: the tile reads quiet (--on-var). */
  dim?: boolean
  /** Paint the row's main line in the tone colour (e.g. the speaking member's name in --ok). */
  highlight?: boolean
  /** Set the row's secondary line in mono (a reading such as "General · 32 ms"). */
  secondaryMono?: boolean
  /** A row that cycles through options (audio devices): [current index, count] → a small pager. */
  pager?: [number, number]
}

/** Stream Deck plugins commonly `setImage` with an SVG data URI (`data:image/svg+xml,…`), which RN's
 * <Image> can't render — pull the raw SVG markup out so we can draw it with react-native-svg. Handles both
 * raw (possibly percent-encoded) and base64 bodies; returns null for a non-SVG (e.g. PNG) data URI. */
function svgFromDataUri(uri: string): string | null {
  const m = /^data:image\/svg\+xml(;base64)?,(.*)$/is.exec(uri)
  if (!m) return null
  const [, base64, body] = m
  let svg: string | null
  if (base64) {
    try {
      svg = typeof atob === 'function' ? atob(body) : null
    } catch {
      svg = null
    }
  } else if (/<svg[\s>]/i.test(body)) {
    svg = body // already raw markup
  } else {
    try {
      svg = decodeURIComponent(body)
    } catch {
      svg = body
    }
  }
  if (!svg) return null
  // Some plugins append junk after the closing tag (e.g. a trailing ';'), which breaks strict SVG parsers —
  // trim to the actual root element.
  const end = svg.lastIndexOf('</svg>')
  return end >= 0 ? svg.slice(0, end + 6) : svg
}

// Legacy text tile (clock, status text): everything centred on both axes.
const ColTile = styled(TileCol)`
  align-items: center;
  justify-content: center;
  gap: 2px;
`
const FillTile = styled(TileCol)`
  padding: 0;
  align-items: stretch;
  justify-content: flex-end;
  overflow: hidden;
`
const FullImage = styled(Image)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
`
const Primary = styled.Text<{ $color: string; $size?: number }>`
  font-family: ${FONT.mono};
  font-size: ${(p) => p.$size ?? 22}px;
  font-weight: 700;
  color: ${(p) => p.$color};
  text-align: center;
`
const Secondary = styled.Text<{ $color: string }>`
  font-family: ${FONT.ui};
  font-size: 12px;
  color: ${(p) => p.$color};
  text-align: center;
`
const NameMicro = styled.Text<{ $color: string }>`
  font-family: ${FONT.uiBold};
  font-size: 11px;
  font-weight: 700;
  color: ${(p) => p.$color};
  text-align: center;
`
const Overlay = styled.Text`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 3px 5px;
  font-family: ${FONT.uiBold};
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  text-align: center;
  background-color: rgba(0, 0, 0, 0.5);
`

/** Button fill / foreground for a tone (canon isBtn). */
function buttonColors(t: Theme, d: ButtonTileData) {
  if (d.tone === 'crit') return { bg: t.crit, fg: t.onStatus, glyph: t.onStatus, sub: t.onStatus }
  if (d.tone === 'critC') return { bg: t.critC, fg: t.crit, glyph: t.crit, sub: t.onVar }
  if (d.tone === 'ok') return { bg: t.okC, fg: t.ok, glyph: t.ok, sub: t.onVar }
  if (d.tone === 'pc') return { bg: t.pc, fg: t.onPc, glyph: t.onPc, sub: t.onPc }
  const fg = d.dim ? t.onVar : t.on
  const glyph = d.dim ? fg : d.tone === 'accent' ? t.primary : d.tone === 'critGlyph' ? t.crit : fg
  return { bg: t.s1, fg, glyph, sub: t.onVar }
}
/** Row icon-chip fill / glyph for a tone (canon isRow). */
function chipColors(t: Theme, d: ButtonTileData) {
  if (d.tone === 'crit') return { bg: t.crit, fg: t.onStatus }
  if (d.tone === 'critC') return { bg: t.critC, fg: t.crit }
  if (d.tone === 'ok') return { bg: t.okC, fg: t.ok }
  if (d.tone === 'accent' || d.tone === 'pc') return { bg: t.pc, fg: t.onPc }
  if (d.tone === 'tertiary') return { bg: t.tc, fg: t.onTc }
  if (d.tone === 'critGlyph' && !d.dim) return { bg: t.s2, fg: t.crit }
  return { bg: t.s2, fg: d.dim ? t.onVar : t.on }
}

function LockBadge({ t }: { t: Theme }) {
  return (
    <View
      style={{
        position: 'absolute',
        top: 6,
        right: 6,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: t.warnC,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="lock" size={12} color={t.warn} />
    </View>
  )
}

/** Canon isBtn: a glyph (icon / emoji / inset image) over an 11.5/700 label, the whole tile in its tone. */
function Button({
  t,
  box,
  d,
  art,
  onPress,
}: {
  t: Theme
  box: WidgetBox
  d: ButtonTileData
  art?: string
  onPress?: () => void
}) {
  const c = buttonColors(t, d)
  // With an icon/art face the label is the main line; with an emoji face the emoji IS the main line.
  const label = d.icon || art ? (d.primary ?? d.secondary) : d.secondary
  const sub = (d.icon || art) && d.primary ? d.secondary : undefined
  // Sizes from the engine's old button (canon round 16 `K.button.old`): on a big tile the face is a share of the
  // smaller side (48 / 64 px its floor), the label 17 with the second line under it; small, 29 / 40 and 11.5.
  const big = box.width >= 100 && box.height >= 100
  const m0 = Math.min(box.width, box.height)
  const emoji = !art && !d.icon
  const iz = art ? (big ? Math.max(64, m0 * 0.42) : 40) : big ? Math.max(48, m0 * (emoji ? 0.4 : 0.36)) : 29
  const lf = big ? 17 : 11.5
  const gap = big ? 10 : 2
  const showSub = !!sub && (big || box.height >= 120)
  const showLabel = !!label && iz + gap + lf * 1.2 + (showSub ? 2 + 11.5 * 1.25 : 0) <= box.height - 6
  const efs = d.fontSize ?? iz * 0.72
  return (
    <Tile t={t} tint={c.bg} alert={false} onPress={onPress} style={box}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap, paddingHorizontal: big ? 14 : 6 }}>
        {art ? (
          <Image
            source={{ uri: art }}
            resizeMode="contain"
            style={{ width: iz, height: iz, borderRadius: big ? 20 : 12 }}
          />
        ) : d.icon ? (
          <Icon name={d.icon} size={iz} color={c.glyph} />
        ) : (
          // An emoji (or any short glyph) the plugin chose as the tile's face.
          <Text style={{ fontSize: efs, lineHeight: efs * 1.1, color: c.fg }}>{d.primary}</Text>
        )}
        {showLabel ? (
          <View style={{ maxWidth: '100%', alignItems: 'center', gap: 2 }}>
            <Text
              numberOfLines={1}
              style={{
                maxWidth: '100%',
                fontFamily: FONT.uiBold,
                fontSize: lf,
                fontWeight: '700',
                letterSpacing: -0.01 * lf,
                color: c.fg,
              }}
            >
              {label}
            </Text>
            {showSub ? (
              <Text
                numberOfLines={1}
                style={{ maxWidth: '100%', fontFamily: FONT.monoReg, fontSize: 11.5, color: c.sub }}
              >
                {sub}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
      {d.badge === 'lock' ? <LockBadge t={t} /> : null}
    </Tile>
  )
}

/** Canon isRow: a 46px tinted icon chip, then a 14/700 main line over a 12px secondary (or a pager). */
function Row({ t, box, d, onPress }: { t: Theme; box: WidgetBox; d: ButtonTileData; onPress?: () => void }) {
  const chip = chipColors(t, d)
  const main = d.primary ?? d.secondary
  const sub = d.primary ? d.secondary : undefined
  const mainColor = d.dim ? t.onVar : d.highlight ? chip.fg : t.on
  return (
    <Tile t={t} onPress={onPress} style={box}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 }}>
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: 15,
            backgroundColor: chip.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={d.icon ?? 'extension'} size={23} color={chip.fg} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text
            numberOfLines={1}
            style={{ fontFamily: FONT.uiBold, fontSize: 14, fontWeight: '700', color: mainColor }}
          >
            {main}
          </Text>
          {sub ? (
            <Text
              numberOfLines={1}
              style={{ fontFamily: d.secondaryMono ? FONT.monoReg : FONT.ui, fontSize: 12, color: t.onVar }}
            >
              {sub}
            </Text>
          ) : null}
          {d.pager ? (
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {Array.from({ length: d.pager[1] }, (_, i) => (
                <View
                  key={i}
                  style={{
                    width: i === d.pager?.[0] ? 16 : 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: i === d.pager?.[0] ? t.primary : t.track,
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>
      </View>
      {d.badge === 'lock' ? <LockBadge t={t} /> : null}
    </Tile>
  )
}

export function ButtonTile({ t, box, color = t.on, displayName, data, image, title, onPress }: ButtonTileProps) {
  const d = data ?? {}
  const wide = box.width >= 100 && box.height < 100 // one cell high, two or more wide (the engine's px rule)
  // A full-bleed image the plugin rendered, optionally captioned. SVG data URIs (the common Stream Deck
  // case) go through react-native-svg; raster/remote images through <Image>. An inset (imagePad) image is an
  // icon instead — the tile renders as a button around it.
  if (image) {
    if (d.imagePad) return <Button t={t} box={box} d={d} art={image} onPress={onPress} />
    const svg = svgFromDataUri(image)
    const caption = d.primary ?? displayName
    return (
      <FillTile t={t} onPress={onPress} style={box}>
        {svg ? (
          <SvgXml xml={svg} width={box.width} height={box.height} preserveAspectRatio="xMidYMid meet" />
        ) : (
          <FullImage resizeMode="cover" source={{ uri: image }} />
        )}
        {caption ? <Overlay numberOfLines={1}>{caption}</Overlay> : null}
      </FillTile>
    )
  }

  if (d.icon && wide) return <Row t={t} box={box} d={d} onPress={onPress} />
  // An icon, or a short glyph + label (an emoji sound), is a button.
  if (d.icon || (d.primary && d.secondary && !d.primary.includes('\n') && [...d.primary].length <= 2)) {
    return <Button t={t} box={box} d={d} onPress={onPress} />
  }

  // Legacy text tile: a mono primary line (may be stacked) + secondary + the user's name.
  const primary = d.primary ?? title
  return (
    <ColTile t={t} onPress={onPress} style={box}>
      {primary ? (
        <Primary $color={color} $size={d.fontSize} numberOfLines={4}>
          {primary}
        </Primary>
      ) : null}
      {d.secondary ? (
        <Secondary $color={t.onVar} numberOfLines={1}>
          {d.secondary}
        </Secondary>
      ) : null}
      {displayName ? (
        <NameMicro $color={t.onVar} numberOfLines={1}>
          {displayName}
        </NameMicro>
      ) : null}
      {!primary && !displayName ? <Icon name="extension" size={30} color={color} /> : null}
    </ColTile>
  )
}
