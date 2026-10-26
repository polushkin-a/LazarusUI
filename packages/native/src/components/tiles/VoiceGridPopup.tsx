import { useEffect, useMemo, useRef, useState } from 'react'
import { View, Text, Pressable, Modal, ScrollView, useWindowDimensions, type ViewInstance } from 'react-native'
import { Icon } from '../../icons/Icon'
import type { Theme } from '../../theme'
import { Avatar, isDarkBg, MAX_VOL, surfaceTokens, volColorFor, withAlpha, type VoiceUser } from './voiceGridParts'

const LAB = { fontSize: 11.5, fontWeight: '700' as const }
const PRESETS = [0, 100, 150, 200]

/** Volume → its state line (colour is never the only signal — there's always a word). */
function volState(t: Theme, v: number): { text: string; fg: string } {
  if (v === 0) return { text: 'Muted for you', fg: t.crit }
  if (v > 150) return { text: 'Boosted — may clip', fg: t.warn }
  if (v === 100) return { text: 'Default', fg: t.onVar }
  return { text: v < 100 ? 'Quieter than default' : 'Louder than default', fg: t.onVar }
}

/**
 * The voice "mixer" bottom sheet (v2 design): opaque, token-coloured, anchored to the thumb. A 64pt fader (the
 * whole block is the hit area, gesture-captured so a finger drifting off keeps the value), quick presets, and a
 * tappable member list. Reports per-user volume via `onUserVolume` (debounced). Your own row is read-only.
 */
export function VoiceGridPopup({
  t,
  users,
  channel,
  openId,
  onPick,
  onClose,
  onUserVolume,
}: {
  t: Theme
  users: VoiceUser[]
  channel?: string | null
  openId: string | null
  onPick: (id: string) => void
  onClose: () => void
  onUserVolume?: (userId: string, volume: number) => void
}) {
  const [drag, setDrag] = useState<number | null>(null)
  const { width: winW, height: winH } = useWindowDimensions()
  const landscape = winW > winH // short viewport — the sheet must cap its height and scroll, not overflow
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const faderRef = useRef<ViewInstance>(null)
  const faderX = useRef(0) // fader's absolute screen x + width, so we can map a touch's pageX to a value
  const faderW = useRef(0)
  const dark = isDarkBg(t.bg)
  const s = surfaceTokens(t, dark)

  useEffect(() => setDrag(null), [openId]) // a fresh member starts from its own volume

  const open = openId ? users.find((u) => u.id === openId) : undefined
  const isSelf = !!open?.self // your own row is read-only — just the roster
  const vol = drag ?? open?.volume ?? 100
  const volFg = volColorFor(t, vol)
  const st = volState(t, vol)
  const setVol = (v: number) => {
    if (!open || open.self) return
    setDrag(v)
    const userId = open.id
    if (sendTimer.current) clearTimeout(sendTimer.current)
    sendTimer.current = setTimeout(() => onUserVolume?.(userId, v), 300)
  }
  // Absolute pageX → value: immune to which child sits under the finger, and it keeps tracking when the
  // finger leaves the fader entirely (clamped at the ends) — the gesture is held by the responder.
  const measureFader = () =>
    faderRef.current?.measureInWindow((x, _y, w) => {
      faderX.current = x
      faderW.current = w
    })
  const setVolFromPage = (pageX: number) => {
    if (faderW.current <= 0) return
    const x = pageX - faderX.current
    setVol(Math.max(0, Math.min(MAX_VOL, Math.round(((x / faderW.current) * MAX_VOL) / 5) * 5)))
  }
  const others = useMemo(() => users.filter((u) => u.id !== openId).slice(0, 6), [users, openId])

  // Memoised so a drag frame (which only changes `vol`) doesn't re-render the 41 ticks or the member rows'
  // gradient avatars — that reconciliation on every pointer move is what made the fader lag.
  const ticks = useMemo(
    () =>
      Array.from({ length: 41 }, (_, k) => {
        const v = k * 5
        const major = v % 50 === 0
        const isDef = v === 100
        const inset = isDef ? 0 : major ? 14 : 22
        return (
          <View
            key={v}
            style={{
              position: 'absolute',
              left: `${(v / MAX_VOL) * 100}%`,
              top: inset,
              bottom: inset,
              width: isDef ? 3 : major ? 2 : 1,
              marginLeft: isDef ? -1.5 : major ? -1 : -0.5,
              borderRadius: 1,
              backgroundColor: isDef ? t.on : withAlpha(t.on, major ? 0.5 : 0.28),
            }}
          />
        )
      }),
    [t.on],
  )
  const memberRows = useMemo(
    () =>
      others.map((m) => {
        const mv = m.volume ?? 100
        return (
          <Pressable
            key={m.id}
            onPress={() => onPick(m.id)}
            style={{
              height: 56,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: 6,
              borderRadius: 14,
            }}
          >
            <Avatar t={t} user={m} size={36} ok={s.ok} cardColor={t.card} badge={16} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '600', color: m.speaking ? s.ok : t.on }}>
                {m.name}
              </Text>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: s.track, marginTop: 5, overflow: 'hidden' }}>
                <View
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${(mv / MAX_VOL) * 100}%`,
                    backgroundColor: volColorFor(t, mv),
                    borderRadius: 2,
                  }}
                />
              </View>
            </View>
            <Text style={{ fontSize: 13, fontWeight: '600', color: mv > 150 ? t.warn : t.onVar }}>{mv}%</Text>
          </Pressable>
        )
      }),
    [others, t, s.ok, s.track, onPick],
  )
  const selAvatar = useMemo(
    () =>
      open ? (
        <Avatar
          t={t}
          user={{ ...open, speaking: false }}
          size={64}
          ok={s.ok}
          cardColor={t.card}
          badge={24}
          ring={{ color: t.primary, width: 3 }}
        />
      ) : null,
    [open, t, s.ok],
  )

  return (
    <Modal visible={!!open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        {/* Scrim: a plain dim (not a blur), tap to dismiss. */}
        <Pressable
          onPress={onClose}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: s.scrim }}
        />

        {open ? (
          <View
            style={{
              width: '100%',
              maxWidth: 560,
              alignSelf: 'center',
              maxHeight: winH * (landscape ? 0.94 : 0.9),
              backgroundColor: t.card,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              borderTopWidth: 1,
              borderColor: t.outline,
            }}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 26 }}
            >
              <View style={{ alignItems: 'center', paddingBottom: 8 }}>
                <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: t.outline }} />
              </View>

              {/* header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ ...LAB, color: t.onVar }}>Voice mixer · {channel || 'General'}</Text>
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 20, fontWeight: '700', color: t.on, marginTop: 2, letterSpacing: -0.2 }}
                  >
                    {open.name}
                    {open.self ? <Text style={{ color: t.onVar, fontWeight: '500' }}> (you)</Text> : null}
                  </Text>
                </View>
                <Pressable
                  onPress={onClose}
                  style={{
                    height: 48,
                    paddingHorizontal: 20,
                    borderRadius: 24,
                    backgroundColor: t.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 15, fontWeight: '600', color: t.onPrimary }}>Done</Text>
                </Pressable>
              </View>

              {/* selected member block */}
              <View
                style={{
                  marginTop: 14,
                  borderRadius: 20,
                  backgroundColor: s.cardHi,
                  padding: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                {selAvatar}
                {isSelf ? (
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ ...LAB, color: t.onVar }}>This is you</Text>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: t.on, marginTop: 3 }}>
                      Your own volume can't be set
                    </Text>
                    <Text style={{ fontSize: 12, color: t.onVar, marginTop: 2 }}>
                      Pick someone below to adjust them
                    </Text>
                  </View>
                ) : (
                  <>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ ...LAB, color: t.onVar }}>Output volume</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 2 }}>
                        <Text
                          style={{
                            fontSize: landscape ? 34 : 46,
                            fontWeight: '700',
                            lineHeight: landscape ? 36 : 48,
                            letterSpacing: -1,
                            color: volFg,
                          }}
                        >
                          {vol}
                        </Text>
                        <Text style={{ fontSize: 20, fontWeight: '600', color: t.onVar, marginBottom: 4 }}>%</Text>
                      </View>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: st.fg, marginTop: 3 }}>{st.text}</Text>
                    </View>
                    <Pressable
                      onPress={() => setVol(100)}
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 16,
                        backgroundColor: t.card,
                        borderWidth: 1,
                        borderColor: t.outline,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name="restart_alt" size={22} color={t.on} />
                    </Pressable>
                  </>
                )}
              </View>

              {isSelf ? null : (
                <>
                  {/* FADER — 64pt tall, the whole block is the hit area. `box-only` keeps the touch target the
                fader itself so `locationX` is always fader-relative — without it, dragging over a child
                tick makes locationX ~0 and the value snaps to the start. */}
                  <View
                    ref={faderRef}
                    pointerEvents="box-only"
                    style={{
                      marginTop: 14,
                      height: 64,
                      borderRadius: 20,
                      backgroundColor: s.track,
                      overflow: 'hidden',
                    }}
                    onLayout={measureFader}
                    onStartShouldSetResponder={() => true}
                    onMoveShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                    onResponderGrant={(e) => {
                      measureFader()
                      setVolFromPage(e.nativeEvent.pageX)
                    }}
                    onResponderMove={(e) => setVolFromPage(e.nativeEvent.pageX)}
                  >
                    <View
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${(vol / MAX_VOL) * 100}%`,
                        backgroundColor: volFg,
                      }}
                    />
                    {ticks}
                    <View
                      style={{
                        position: 'absolute',
                        left: `${(vol / MAX_VOL) * 100}%`,
                        top: 8,
                        bottom: 8,
                        width: 8,
                        marginLeft: -4,
                        borderRadius: 5,
                        backgroundColor: t.on,
                      }}
                    />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: t.onVar }}>0</Text>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: t.on }}>100 · default</Text>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: t.onVar }}>200</Text>
                  </View>

                  {/* presets */}
                  <View style={{ marginTop: 12, flexDirection: 'row', gap: 8 }}>
                    {PRESETS.map((p) => {
                      const on = vol === p
                      return (
                        <Pressable
                          key={p}
                          onPress={() => setVol(p)}
                          style={{
                            flex: 1,
                            height: 48,
                            borderRadius: 16,
                            backgroundColor: on ? t.primary : s.cardHi,
                            borderWidth: 1,
                            borderColor: on ? t.primary : t.outline,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{ fontSize: 14, fontWeight: '600', color: on ? t.onPrimary : t.on }}>
                            {p === 0 ? 'Mute' : `${p}%`}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </>
              )}

              {/* member rows (memoised — don't re-render on a drag frame) */}
              {others.length ? (
                <>
                  <Text style={{ ...LAB, color: t.onVar, marginTop: 16 }}>In channel · {users.length}</Text>
                  <View style={{ marginTop: 6 }}>{memberRows}</View>
                </>
              ) : null}
            </ScrollView>
          </View>
        ) : null}
      </View>
    </Modal>
  )
}
