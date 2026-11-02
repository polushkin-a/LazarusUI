import { type SteamTileData, type SteamVM, type StTok, steamVM } from '@lazarus-ui/core'
import { useEffect, useRef, useState } from 'react'
import { Animated, Image, Pressable, ScrollView, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { Msg, NATIVE } from './spotifyParts'
import { ArtRect, Badge, Corner, FILL, Face, Logo, shadow, tok, Veil } from './steamParts'

const cells = (px: number) => Math.max(1, Math.round((px + 16) / 90))

/** The pill button inside a tile (Resume): squares off and sinks to .94 while pressed. */
function Act({
  t,
  label,
  icon,
  h,
  onPress,
}: {
  t: Theme
  label: string
  icon: string
  h: number
  onPress?: () => void
}) {
  const [down, setDown] = useState(false)
  const s = useRef(new Animated.Value(1)).current
  const press = (on: boolean) => {
    setDown(on)
    Animated.spring(s, { toValue: on ? 0.94 : 1, useNativeDriver: NATIVE, speed: 28, bounciness: 6 }).start()
  }
  return (
    <Pressable onPressIn={() => press(true)} onPressOut={() => press(false)} onPress={onPress} style={{ marginTop: 4 }}>
      <Animated.View
        style={{
          height: h,
          paddingLeft: 12,
          paddingRight: 16,
          borderRadius: down ? 12 : h / 2,
          backgroundColor: t.primary,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          transform: [{ scale: s }],
        }}
      >
        <Icon name={icon} size={20} color={t.onPrimary} />
        <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.onPrimary }}>{label}</Text>
      </Animated.View>
    </Pressable>
  )
}

/** The text column of a Steam tile's box: eyebrow, logo, title, big number, sub, bar, footer, action. */
function TextCol({ t, vm, color, onAct }: { t: Theme; vm: SteamVM; color: string; onAct?: () => void }) {
  const x = vm.text ?? {}
  const b = vm.box
  const c = (k: StTok | undefined, d: string) => (k ? tok(t, k) : d)
  return (
    <View
      style={{
        width: b?.auto ? undefined : '100%',
        // Canon `flex: 0 0 auto`: the column keeps its height and overflows the box evenly (a 4×1 holds four rows).
        flexGrow: b?.grow ? 1 : 0,
        flexShrink: 0,
        minWidth: 0,
        gap: b?.gap,
        justifyContent: b?.justify,
        alignItems: b?.align === 'stretch' ? 'flex-start' : b?.align,
      }}
    >
      {x.eye ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' }}>
          {x.eyeIcon ? <Icon name={x.eyeIcon} size={15} color={c(x.eyeTone, t.onVar)} /> : null}
          <Text
            numberOfLines={1}
            style={{
              flexShrink: 1,
              fontFamily: FONT.uiBold,
              fontSize: 12,
              fontWeight: '700',
              color: c(x.eyeTone, t.onVar),
            }}
          >
            {x.eye}
          </Text>
        </View>
      ) : null}
      {x.logo ? <Logo text={x.logo} uri={x.logoUri} fs={x.logoFs ?? 24} color={color} /> : null}
      {x.title ? (
        <Text
          numberOfLines={x.titleLines ?? 1}
          style={{
            flexShrink: 0,
            fontFamily: FONT.uiBold,
            fontSize: x.titleFs ?? 15,
            fontWeight: '800',
            letterSpacing: -0.025 * (x.titleFs ?? 15),
            lineHeight: Math.round((x.titleFs ?? 15) * 1.15),
            color,
            textAlign: b?.center ? 'center' : 'left',
          }}
        >
          {x.title}
        </Text>
      ) : null}
      {x.big ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, maxWidth: '100%' }}>
          <Text
            style={{
              fontFamily: FONT.monoBold,
              fontSize: x.bigFs ?? 26,
              fontWeight: '700',
              letterSpacing: -0.05 * (x.bigFs ?? 26),
              color: c(x.bigTone, color),
            }}
          >
            {x.big}
          </Text>
          {x.bigUnit ? (
            <Text
              numberOfLines={1}
              style={{ flexShrink: 1, fontFamily: FONT.uiMed, fontSize: 12.5, fontWeight: '600', color: t.onVar }}
            >
              {x.bigUnit}
            </Text>
          ) : null}
        </View>
      ) : null}
      {x.sub ? (
        <Text
          numberOfLines={1}
          style={{
            fontFamily: FONT.ui,
            fontSize: x.subFs ?? 12.5,
            fontWeight: '500',
            color: c(x.subTone, t.onVar),
            maxWidth: '100%',
            textAlign: b?.center ? 'center' : 'left',
          }}
        >
          {x.sub}
        </Text>
      ) : null}
      {x.bar !== undefined ? (
        <View
          style={{
            alignSelf: 'stretch',
            height: x.barH ?? 6,
            borderRadius: 99,
            backgroundColor: c(x.barTrack, t.track),
            overflow: 'hidden',
          }}
        >
          <View
            style={{ height: '100%', width: `${x.bar}%`, borderRadius: 99, backgroundColor: c(x.barTone, t.primary) }}
          />
        </View>
      ) : null}
      {x.footL || x.footR ? (
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text
            numberOfLines={1}
            style={{ flexShrink: 1, fontFamily: FONT.monoBold, fontSize: 11.5, fontWeight: '600', color: t.onVar }}
          >
            {x.footL ?? ''}
          </Text>
          <Text style={{ fontFamily: FONT.monoBold, fontSize: 11.5, fontWeight: '600', color: t.onVar }}>
            {x.footR ?? ''}
          </Text>
        </View>
      ) : null}
      {x.act ? <Act t={t} label={x.act.label} icon={x.act.icon} h={x.act.h} onPress={onAct} /> : null}
    </View>
  )
}

export interface SteamTileProps {
  t: Theme
  box: WidgetBox
  vm: SteamVM
  /** The tile was tapped — the plugin's verb is `vm.tap`. */
  onPress?: () => void
  /** The in-tile action (Resume). */
  onAct?: () => void
  /** Status 2×2: a status was picked. */
  onPick?: (status: string) => void
  /** Friends: a face / row was tapped (its SteamID), or "+N" ('' — open the Friends list). */
  onFriend?: (id: string) => void
}

/** The rows' column: a vertical scroll of all of them (Friends), or the rows that fit (Achievements). */
function Rows({ scroll, children }: { scroll: boolean; children: React.ReactNode }) {
  if (!scroll) return <View style={{ gap: 6, alignSelf: 'stretch' }}>{children}</View>
  return (
    <ScrollView
      style={{ flex: 1, minHeight: 0, alignSelf: 'stretch' }}
      contentContainerStyle={{ gap: 6 }}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  )
}

/** A face or row in a Friends list as its own button: dims while pressed. Not a button without `id`. */
function FriendPress({
  id,
  onFriend,
  style,
  children,
}: {
  id?: string
  onFriend?: (id: string) => void
  style: object
  children: React.ReactNode
}) {
  if (id === undefined || !onFriend) return <View style={style}>{children}</View>
  return (
    <Pressable onPress={() => onFriend(id)} style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}>
      {children}
    </Pressable>
  )
}

/** A Steam tile from its layout (core `steamVM`; canon "Block - Steam Tiles"). */
export function SteamTile({ t, box, vm, onPress, onAct, onPick, onFriend }: SteamTileProps) {
  const cw = cells(box.width)
  const ch = cells(box.height)
  if (vm.msg)
    return (
      <Tile t={t} style={box} onPress={vm.tap ? onPress : undefined}>
        <Msg t={t} cw={cw} ch={ch} icon={vm.msg.icon} title={vm.msg.title} sub={vm.msg.sub} />
      </Tile>
    )
  const b = vm.box
  const color = b ? tok(t, b.tone) : t.on
  const ctr = vm.center
  const innerW = b ? box.width - b.l - b.r : 0
  return (
    <Tile
      t={t}
      style={box}
      tint={vm.surface === 'pc' ? t.pc : undefined}
      alert={false}
      onPress={vm.tap ? onPress : undefined}
    >
      {vm.art ? <ArtRect a={vm.art} /> : null}
      {vm.logoOver ? (
        <View style={{ position: 'absolute', left: vm.logoOver.l, right: vm.logoOver.r, bottom: vm.logoOver.b }}>
          <Logo text={vm.logoOver.text} uri={vm.logoOver.uri} fs={vm.logoOver.fs} color={tok(t, 'light')} />
        </View>
      ) : null}
      {b ? (
        <View
          style={{
            position: 'absolute',
            left: b.l,
            top: b.t,
            right: b.r,
            bottom: b.b,
            flexDirection: b.dir,
            justifyContent: b.justify,
            alignItems: b.align,
            gap: b.gap,
            minWidth: 0,
          }}
        >
          {vm.avatars ? (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {vm.avatars.faces.map((f, i) => (
                <View key={f.name + i} style={{ marginLeft: i ? -10 : 0 }}>
                  <Face t={t} f={{ ...f, ring: '0 0 0 2.5px var(--s1)' }} z={vm.avatars?.z ?? 32} />
                </View>
              ))}
            </View>
          ) : null}
          {vm.text ? <TextCol t={t} vm={vm} color={color} onAct={onAct} /> : null}
          {vm.faces ? (
            <ScrollView
              style={{ flex: 1, minHeight: 0 }}
              contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, columnGap: 4 }}
              showsVerticalScrollIndicator={false}
            >
              {vm.faces.list.map((f, i) => {
                const w = (innerW - (vm.faces?.cols ?? 1) * 4 + 4) / (vm.faces?.cols ?? 1)
                const z = vm.faces?.z ?? 34
                return (
                  <FriendPress
                    key={f.id ?? i}
                    id={f.id}
                    onFriend={onFriend}
                    style={{ width: w, alignItems: 'center', gap: 6, opacity: f.dim ? 0.55 : 1 }}
                  >
                    <Face t={t} f={f} z={z} fs={Math.round(z * 0.42)} />
                    <View style={{ alignItems: 'center', maxWidth: '100%' }}>
                      <Text
                        numberOfLines={1}
                        style={{ fontFamily: FONT.uiBold, fontSize: vm.faces?.fs, fontWeight: '700', color: t.on }}
                      >
                        {f.name}
                      </Text>
                      {vm.faces?.sub ? (
                        <Text numberOfLines={1} style={{ fontSize: 11, color: tok(t, f.subTone) }}>
                          {f.sub}
                        </Text>
                      ) : null}
                    </View>
                  </FriendPress>
                )
              })}
            </ScrollView>
          ) : null}
          {vm.rows ? (
            <Rows scroll={!!vm.rows.scroll}>
              {vm.rows.list.map((r, i) => {
                const z = vm.rows?.z ?? 34
                return (
                  <FriendPress
                    key={i}
                    id={r.face?.id}
                    onFriend={onFriend}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      height: vm.rows?.h,
                      opacity: r.dim ? 0.6 : 1,
                    }}
                  >
                    {r.face ? (
                      <View style={{ marginLeft: 4 }}>
                        <Face t={t} f={r.face} z={z} />
                      </View>
                    ) : null}
                    {r.icon ? (
                      <View
                        style={{
                          width: z,
                          height: z,
                          borderRadius: 10,
                          overflow: 'hidden',
                          backgroundColor: tok(t, r.icon.bg),
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {r.icon.img ? (
                          <Image source={{ uri: r.icon.img }} style={FILL} />
                        ) : (
                          <Icon name={r.icon.glyph} size={19} color={tok(t, r.icon.fg)} />
                        )}
                      </View>
                    ) : null}
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        numberOfLines={1}
                        style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.on }}
                      >
                        {r.title}
                      </Text>
                      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '500', color: tok(t, r.subTone) }}>
                        {r.sub}
                      </Text>
                    </View>
                    {r.art ? (
                      <Image
                        source={{ uri: r.art }}
                        style={{ width: 64, height: 30, borderRadius: 8 }}
                        resizeMode="cover"
                      />
                    ) : null}
                  </FriendPress>
                )
              })}
            </Rows>
          ) : null}
          {vm.icons ? (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {vm.icons.list.map((ic, i) => (
                <View
                  key={i}
                  style={{
                    width: vm.icons?.z,
                    height: vm.icons?.z,
                    borderRadius: 10,
                    overflow: 'hidden',
                    backgroundColor: tok(t, ic.bg),
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {ic.img ? (
                    <Image source={{ uri: ic.img }} style={FILL} />
                  ) : (
                    <Icon name={ic.glyph} size={vm.icons?.fs} color={tok(t, ic.fg)} />
                  )}
                </View>
              ))}
            </View>
          ) : null}
          {vm.opts ? <StatusPicker t={t} opts={vm.opts} onPick={onPick} /> : null}
        </View>
      ) : null}
      {ctr ? (
        <View
          style={[
            FILL,
            {
              flexDirection: ctr.dir,
              alignItems: 'center',
              justifyContent: 'center',
              gap: ctr.gap,
              paddingHorizontal: 14,
            },
          ]}
        >
          <View style={{ width: ctr.z, height: ctr.z }}>
            {ctr.face ? (
              <Face t={t} f={{ ...ctr.face, ring: ctr.ring ?? 'none' }} z={ctr.z} fs={ctr.iconFs} />
            ) : (
              <View
                style={{
                  width: ctr.z,
                  height: ctr.z,
                  borderRadius: ctr.z / 2,
                  backgroundColor: tok(t, ctr.bg),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={ctr.icon ?? 'sports_esports'} size={ctr.iconFs} color={tok(t, ctr.fg)} />
              </View>
            )}
            {ctr.dot ? <Dot t={t} d={ctr.dot} /> : null}
          </View>
          {ctr.label ? (
            <View style={{ alignItems: ctr.start ? 'flex-start' : 'center', flexShrink: 1, minWidth: 0, gap: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: FONT.uiBold,
                  fontSize: ctr.labelFs,
                  fontWeight: '700',
                  letterSpacing: -0.01 * ctr.labelFs,
                  color: vm.surface === 'pc' ? t.onPc : t.on,
                }}
              >
                {ctr.label}
              </Text>
              {ctr.sub ? (
                <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '500', color: tok(t, ctr.subTone) }}>
                  {ctr.sub}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
      {vm.badge ? <Badge t={t} b={vm.badge} /> : null}
      {vm.corner ? <Corner t={t} c={vm.corner} /> : null}
      {vm.veil ? <Veil t={t} z={vm.veil.z} text={vm.veil.text} /> : null}
    </Tile>
  )
}

/** The status dot on an avatar: filled, or hollow (a ring) when it is only the status we last set. */
function Dot({ t, d }: { t: Theme; d: { tone: StTok; hollow: boolean; z: number; off: number } }) {
  const c = tok(t, d.tone)
  return (
    <View
      style={{
        position: 'absolute',
        right: d.off,
        bottom: d.off,
        width: d.z,
        height: d.z,
        borderRadius: d.z / 2,
        backgroundColor: d.hollow ? t.s1 : c,
        boxShadow: shadow(t, d.hollow ? `inset 0 0 0 2.5px ${c}, 0 0 0 3px var(--s1)` : '0 0 0 3px var(--s1)'),
      }}
    />
  )
}

/** Status 2×2: all four as direct choices; the current one squares off on --pc. */
function StatusPicker({
  t,
  opts,
  onPick,
}: {
  t: Theme
  opts: NonNullable<SteamVM['opts']>
  onPick?: (v: string) => void
}) {
  const cell = (o: (typeof opts)[number]) => (
    <Pressable
      key={o.value}
      onPress={() => onPick?.(o.value)}
      style={{
        flex: 1,
        borderRadius: o.on ? 16 : 24,
        backgroundColor: o.on ? t.pc : t.s2,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      }}
    >
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: o.hollow ? 'transparent' : tok(t, o.dot),
          boxShadow: o.hollow ? `inset 0 0 0 ${o.on ? 2.5 : 2}px ${tok(t, o.dot)}` : undefined,
        }}
      />
      <Text style={{ fontFamily: FONT.uiBold, fontSize: 12.5, fontWeight: '700', color: o.on ? t.onPc : t.on }}>
        {o.label}
      </Text>
    </Pressable>
  )
  return (
    <View style={{ flex: 1, alignSelf: 'stretch', gap: 6 }}>
      <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>{opts.slice(0, 2).map(cell)}</View>
      <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>{opts.slice(2).map(cell)}</View>
    </View>
  )
}

/** A clock that ticks once a second while `on` — the running game's session timer. */
function useNow(on: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!on) return
    const iv = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(iv)
  }, [on])
  return now
}

export interface SteamWidgetProps {
  t: Theme
  box: WidgetBox
  data: SteamTileData
  /** A tap (with the plugin's verb), Resume, or a picked status. */
  onInput?: (verb: string, value?: string) => void
}

/** A Steam plugin tile: lays the payload out for this size (core `steamVM`) and draws it. */
export function SteamWidget({ t, box, data, onInput }: SteamWidgetProps) {
  const now = useNow(!!data.startedAt)
  const vm = steamVM(data, cells(box.width), cells(box.height), box.width, box.height, now)
  return (
    <SteamTile
      t={t}
      box={box}
      vm={vm}
      onPress={() => vm.tap && onInput?.(vm.tap)}
      onAct={() => onInput?.('resume')}
      onPick={(s) => onInput?.('status', s)}
      onFriend={(id) => onInput?.('chat', id)}
    />
  )
}
