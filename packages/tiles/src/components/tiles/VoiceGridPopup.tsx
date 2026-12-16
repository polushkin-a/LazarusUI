import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { View, Text, Pressable, Modal, useWindowDimensions, type ViewInstance } from 'react-native'
import { Icon, sliderA11y } from '@lazarus-ui/native'
import type { TileText } from '../../engine'
import { useTileOverlay } from '../../overlay'
import { useTileText } from '../text'
import { FONT, type Theme } from '@lazarus-ui/native'
import { Avatar, isDarkBg, MAX_VOL, surfaceTokens, volColorFor, type VoiceUser } from './voiceGridParts'

/** The quick levels; 0 reads "Mute". */
const PRESETS = [0, 100, 150, 200]
/** After a value is sent the sheet shows it until the PC echoes it (or this long), so the handle doesn't jump back; then
 * the member's own volume shows again, whoever changed it. */
const HOLD_MS = 700
const TICKS = [25, 50, 75, 100, 125, 150, 175]

/** Volume → its state line (colour is never the only signal — there's always a word). */
function volState(t: Theme, tx: TileText, v: number): { text: string; fg: string } {
  if (v === 0) return { text: tx.mutedForYou, fg: t.crit }
  if (v > 150) return { text: tx.boosted, fg: t.warn }
  if (v === 100) return { text: tx.defaultLevel, fg: t.onVar }
  return { text: v < 100 ? tx.quieter : tx.louder, fg: t.onVar }
}

/** A finger position along the fader → a volume in `step`-% notches, pulled onto the 100% detent within ±step. */
function toVolume(x: number, w: number, step: number): number {
  const s = Math.max(1, step)
  const v = Math.round(((Math.max(0, Math.min(w, x)) / w) * MAX_VOL) / s) * s
  return Math.abs(v - 100) <= s ? 100 : v
}

/**
 * The selected member's block, fader and presets (canon Mixer sheet). It owns the dragged value, so a finger move
 * re-renders only this — not the sheet's avatars and member list (that reconciliation on every move is what made
 * the fader lag). The fader is the whole 64pt block, held by the responder so a finger drifting off keeps it; the
 * value comes from the absolute pageX against the fader's measured window x, immune to the child under the finger.
 */
const MixerControls = memo(function MixerControls({
  t,
  user,
  avatar,
  compact,
  onUserVolume,
  step = 5,
}: {
  t: Theme
  user: VoiceUser
  avatar: React.ReactNode
  /** Landscape: tighter gaps and a smaller value, so the side sheet fits a short screen without scrolling. */
  compact?: boolean
  onUserVolume?: (userId: string, volume: number) => void
  /** The fader's notch, % (the voice tile's setting; default 5). */
  step?: number
}) {
  const gap = compact ? 10 : 14
  const valueSize = compact ? 44 : 52
  const [drag, setDrag] = useState<number | null>(null)
  const [faderW, setFaderW] = useState(0)
  const faderRef = useRef<ViewInstance>(null)
  const faderX = useRef(0)
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const frame = useRef<number | null>(null)
  const latest = useRef<number | null>(null)
  const held = useRef(false) // a finger on the fader: what it shows stays until it lets go
  useEffect(() => setDrag(null), [user.id]) // a fresh member starts from its own volume
  // The echo arrived: the member's volume is the PC's again (a later change from elsewhere shows).
  // Not under a finger still on the fader: what it shows stays until it lets go.
  useEffect(() => {
    if (drag !== null && user.volume === drag && sendTimer.current === null && !held.current) setDrag(null)
  }, [user.volume, drag])
  // Closed (or its member changes) with a value still waiting: it goes out, to the member it was set for.
  const flush = useRef<() => void>(() => {})
  flush.current = () => {
    if (sendTimer.current && latest.current !== null) onUserVolume?.(user.id, latest.current)
  }
  useEffect(
    () => () => {
      flush.current()
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      if (sendTimer.current) clearTimeout(sendTimer.current)
      sendTimer.current = null
      clearTimeout(holdTimer.current)
    },
    [],
  )
  const vol = drag ?? user.volume ?? 100
  const fg = volColorFor(t, vol)
  const tx = useTileText()
  const st = volState(t, tx, vol)
  const send = (v: number) => {
    if (sendTimer.current) clearTimeout(sendTimer.current)
    sendTimer.current = null
    onUserVolume?.(user.id, v)
    if (!held.current) hold()
  }
  // No echo a moment after the value went out (the PC clamped it, or no one listens): the member's own value shows.
  const hold = () => {
    clearTimeout(holdTimer.current)
    holdTimer.current = setTimeout(() => {
      if (sendTimer.current === null && !held.current) setDrag(null)
    }, HOLD_MS)
  }
  // A drag: touch events can outpace the screen, so they're coalesced to one render per frame with the newest
  // value, and the PC hears it 300 ms after the finger rests (or at once on release, below).
  const set = (v: number) => {
    latest.current = v
    clearTimeout(holdTimer.current)
    if (frame.current === null)
      frame.current = requestAnimationFrame(() => {
        frame.current = null
        if (latest.current !== null) setDrag(latest.current)
      })
    if (sendTimer.current) clearTimeout(sendTimer.current)
    sendTimer.current = setTimeout(() => send(v), 300)
  }
  // A tap (reset, presets) or a release: render and send now.
  const commit = (v: number) => {
    latest.current = v
    setDrag(v)
    send(v)
  }
  // The finger lets go: a value still waiting goes out now; one sent while the finger rested starts its wait now.
  const letGo = () => {
    held.current = false
    if (latest.current === null) return
    if (sendTimer.current) commit(latest.current)
    else hold()
  }
  const measure = () =>
    faderRef.current?.measureInWindow((x, _y, w) => {
      faderX.current = x
      setFaderW(w)
    })
  const at = (v: number) => (faderW * v) / MAX_VOL
  // A screen reader swipes the fader a notch at a time; each one is sent at once, like a preset.
  const a11y = sliderA11y(user.name, 0, MAX_VOL, Math.max(1, step), vol, `${vol}%, ${st.text}`, (v) => commit(v))

  return (
    <>
      <View
        style={{
          marginTop: gap,
          borderRadius: 26,
          backgroundColor: t.s2,
          padding: gap,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
        }}
      >
        {avatar}
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
            <Text
              style={{
                fontFamily: FONT.monoBold,
                fontSize: valueSize,
                fontWeight: '700',
                letterSpacing: -valueSize * 0.08,
                lineHeight: valueSize,
                color: fg,
              }}
            >
              {vol}
            </Text>
            <Text style={{ fontSize: 20, fontWeight: '600', color: t.onVar }}>%</Text>
          </View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: st.fg, marginTop: 6 }}>{st.text}</Text>
        </View>
        <Pressable
          onPress={() => commit(100)}
          accessibilityRole="button"
          accessibilityLabel={tx.resetTo100}
          style={{
            width: 52,
            height: 52,
            borderRadius: 18,
            backgroundColor: t.s3,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="restart_alt" size={24} color={t.on} />
        </Pressable>
      </View>

      <View
        ref={faderRef}
        testID="voice-fader"
        {...a11y}
        pointerEvents="box-only"
        style={{ marginTop: gap, height: 64 }}
        onLayout={measure}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          held.current = true
          measure()
          if (faderW > 0) set(toVolume(e.nativeEvent.pageX - faderX.current, faderW, step))
        }}
        onResponderMove={(e) => faderW > 0 && set(toVolume(e.nativeEvent.pageX - faderX.current, faderW, step))}
        onResponderRelease={letGo}
        onResponderTerminate={letGo}
      >
        {/* fill and rest stop 8 short of the handle on each side (canon split track) */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: Math.max(0, at(vol) - 8),
            borderTopLeftRadius: 22,
            borderBottomLeftRadius: 22,
            borderTopRightRadius: 8,
            borderBottomRightRadius: 8,
            backgroundColor: fg,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: Math.min(faderW, at(vol) + 8),
            right: 0,
            top: 0,
            bottom: 0,
            borderTopLeftRadius: 8,
            borderBottomLeftRadius: 8,
            borderTopRightRadius: 22,
            borderBottomRightRadius: 22,
            backgroundColor: t.track,
          }}
        />
        {TICKS.map((v) => {
          const detent = v === 100
          const covered = v <= vol
          return (
            <View
              key={v}
              style={{
                position: 'absolute',
                left: at(v) - (detent ? 2 : 1.5),
                top: 32 - (detent ? 14 : 5),
                width: detent ? 4 : 3,
                height: detent ? 28 : 10,
                borderRadius: 2,
                backgroundColor: covered ? t.onPrimary : detent ? t.on : t.outline,
              }}
            />
          )
        })}
        <View
          style={{
            position: 'absolute',
            left: at(vol) - 3,
            top: -4,
            bottom: -4,
            width: 6,
            borderRadius: 3,
            backgroundColor: t.on,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: compact ? 6 : 8 }}>
        {tx.levelMarks.map((s, i) => (
          <Text
            key={s}
            style={{ fontFamily: FONT.monoBold, fontSize: 12, fontWeight: '600', color: i === 1 ? t.on : t.onVar }}
          >
            {s}
          </Text>
        ))}
      </View>

      {/* presets: a connected group; the picked one grows ×1.35 and rounds fully */}
      <View style={{ marginTop: gap, flexDirection: 'row', gap: 3 }}>
        {PRESETS.map((v, i) => {
          const label = v === 0 ? tx.mute : `${v}%`
          const on = vol === v
          const outer = (edge: boolean) => (on || edge ? 25 : 8)
          return (
            <Pressable
              key={v}
              onPress={() => commit(v)}
              accessibilityRole="button"
              aria-selected={on}
              style={{
                flex: on ? 1.35 : 1,
                height: 50,
                borderTopLeftRadius: outer(i === 0),
                borderBottomLeftRadius: outer(i === 0),
                borderTopRightRadius: outer(i === PRESETS.length - 1),
                borderBottomRightRadius: outer(i === PRESETS.length - 1),
                backgroundColor: on ? t.primary : t.s2,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 14.5, fontWeight: '700', color: on ? t.onPrimary : t.on }}>{label}</Text>
            </Pressable>
          )
        })}
      </View>
    </>
  )
})

/**
 * The voice mixer sheet (canon "Block - Discord Voice Mixer" §2). Portrait: a bottom sheet (--s1, r36 top, a grab
 * handle) with the member list under the controls. Landscape: a side sheet over the right half (r36 on the left),
 * where a strip of 36pt avatars ("Tap to switch") replaces the list. Opaque, no blur. Reports per-user volume via
 * `onUserVolume` (debounced); your own row is read-only.
 */
export function VoiceGridPopup({
  t,
  users,
  channel,
  openId,
  onPick,
  onClose,
  onUserVolume,
  step,
}: {
  t: Theme
  users: VoiceUser[]
  channel?: string | null
  openId: string | null
  onPick: (id: string) => void
  onClose: () => void
  onUserVolume?: (userId: string, volume: number) => void
  /** The fader's notch, % (default 5). */
  step?: number
}) {
  const { width: winW, height: winH } = useWindowDimensions()
  const landscape = winW > winH
  const s = surfaceTokens(t, isDarkBg(t.bg))
  const tx = useTileText()
  const open = openId ? users.find((u) => u.id === openId) : undefined
  useTileOverlay(!!open) // the app may hold its telemetry re-renders while the sheet is up
  // The sheet never scrolls (a scroll view under the fader stole and stuttered its drag), so it shows what fits:
  // portrait, as many member rows (58pt) as the 90%-height sheet has room for under the controls (~440pt);
  // landscape, as many 36pt avatars as the half-width strip holds next to its "Tap to switch" label.
  const maxRows = Math.max(2, Math.floor((winH * 0.9 - 440) / 58))
  const maxStrip = Math.max(3, Math.floor((winW / 2 - 36 - 96) / 42))
  const others = useMemo(() => users.filter((u) => u.id !== openId).slice(0, maxRows), [users, openId, maxRows])

  const selAvatar = useMemo(
    () =>
      open ? (
        <Avatar
          t={t}
          user={{ ...open, speaking: false }}
          size={landscape ? 56 : 68}
          ok={s.ok}
          cardColor={t.s2}
          badge={24}
          ring={{ color: t.primary, width: 3 }}
        />
      ) : null,
    [open, t, s.ok, landscape],
  )
  // Portrait: the other members as rows with their volume bar; tap one to switch to it.
  const memberRows = useMemo(
    () =>
      others.map((m) => {
        const mv = m.volume ?? 100
        return (
          <Pressable
            key={m.id}
            onPress={() => onPick(m.id)}
            accessibilityRole="button"
            style={{
              height: 58,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: 8,
              borderRadius: 18,
            }}
          >
            <Avatar t={t} user={m} size={38} ok={s.ok} cardColor={t.s1} badge={15} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ fontSize: 14.5, fontWeight: '700', color: m.speaking ? s.ok : t.on }}>
                {m.name}
              </Text>
              <View style={{ height: 5, flexDirection: 'row', gap: 2, marginTop: 6 }}>
                <View
                  style={{
                    width: `${(mv / MAX_VOL) * 100}%`,
                    borderTopLeftRadius: 3,
                    borderBottomLeftRadius: 3,
                    borderRadius: 1,
                    backgroundColor: volColorFor(t, mv),
                  }}
                />
                <View
                  style={{
                    flex: 1,
                    borderTopRightRadius: 3,
                    borderBottomRightRadius: 3,
                    borderRadius: 1,
                    backgroundColor: t.track,
                  }}
                />
              </View>
            </View>
            <Text
              style={{
                fontFamily: FONT.monoBold,
                fontSize: 14,
                fontWeight: '700',
                minWidth: 44,
                textAlign: 'right',
                color: mv > 150 ? t.warn : t.onVar,
              }}
            >
              {mv}%
            </Text>
          </Pressable>
        )
      }),
    [others, t, s.ok, onPick],
  )
  // Landscape: every member as a 36pt avatar; the selected one squares off (r12) under a --primary ring.
  const strip = useMemo(
    () =>
      // the selected one always shows, then the rest in order
      [...users.filter((m) => m.id === openId), ...users.filter((m) => m.id !== openId)].slice(0, maxStrip).map((m) => (
        <Pressable
          key={m.id}
          onPress={() => onPick(m.id)}
          accessibilityRole="button"
          accessibilityLabel={m.name}
          aria-selected={m.id === openId}
        >
          <Avatar
            t={t}
            user={m}
            size={36}
            ok={s.ok}
            cardColor={t.s1}
            badge={14}
            ring={m.id === openId ? { color: t.primary, width: 3 } : undefined}
          />
        </Pressable>
      )),
    [users, openId, t, s.ok, onPick, maxStrip],
  )

  const sheet = landscape
    ? {
        position: 'absolute' as const,
        left: '50%' as const,
        right: 0,
        top: 0,
        bottom: 0,
        borderTopLeftRadius: 36,
        borderBottomLeftRadius: 36,
      }
    : { width: '100%' as const, maxHeight: winH * 0.9, borderTopLeftRadius: 36, borderTopRightRadius: 36 }

  return (
    <Modal
      visible={!!open}
      transparent
      animationType={landscape ? 'fade' : 'slide'}
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        {/* Scrim: a plain dim (not a blur), tap to dismiss. */}
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={tx.close}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: s.scrim }}
        />

        {open ? (
          <View
            style={{
              ...sheet,
              backgroundColor: t.s1,
              borderTopWidth: 1,
              borderLeftWidth: landscape ? 1 : 0,
              borderColor: t.outline,
            }}
          >
            <View
              style={
                landscape
                  ? { flex: 1, justifyContent: 'center', paddingVertical: 16, paddingHorizontal: 18 }
                  : { paddingTop: 10, paddingHorizontal: 18, paddingBottom: 30 }
              }
            >
              {landscape ? null : (
                <View style={{ alignItems: 'center', paddingBottom: 10 }}>
                  <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: t.outline }} />
                </View>
              )}

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: t.onVar }}>
                    {tx.voiceMixerOf(channel || tx.generalChannel)}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 24, fontWeight: '800', color: t.on, marginTop: 2, letterSpacing: -0.8 }}
                  >
                    {open.name}
                    {open.self ? <Text style={{ color: t.onVar, fontWeight: '500' }}>{tx.youMark}</Text> : null}
                  </Text>
                </View>
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  style={{
                    height: 48,
                    paddingHorizontal: 22,
                    borderRadius: 24,
                    backgroundColor: t.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 15, fontWeight: '700', color: t.onPrimary }}>{tx.done}</Text>
                </Pressable>
              </View>

              {open.self ? (
                <View
                  style={{
                    marginTop: 14,
                    borderRadius: 26,
                    backgroundColor: t.s2,
                    padding: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  {selAvatar}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: '600', color: t.onVar }}>{tx.thisIsYou}</Text>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: t.on, marginTop: 3 }}>{tx.ownVolume}</Text>
                    <Text style={{ fontSize: 12, color: t.onVar, marginTop: 2 }}>{tx.pickSomeone}</Text>
                  </View>
                </View>
              ) : (
                <MixerControls
                  t={t}
                  user={open}
                  avatar={selAvatar}
                  compact={landscape}
                  onUserVolume={onUserVolume}
                  step={step}
                />
              )}

              {landscape ? (
                <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {strip}
                  <Text style={{ fontSize: 12, fontWeight: '600', color: t.onVar, marginLeft: 4 }}>
                    {tx.tapToSwitch}
                  </Text>
                </View>
              ) : others.length ? (
                <>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: t.onVar, marginTop: 18 }}>
                    {tx.inChannel(users.length)}
                  </Text>
                  <View style={{ marginTop: 6 }}>{memberRows}</View>
                </>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  )
}
