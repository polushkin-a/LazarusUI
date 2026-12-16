import { type WaveChannel, type WaveMix, waveSheet, withText } from '../../engine'
import { useTileText } from '../text'
import { Image, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Switch } from '@lazarus-ui/native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { WaveFader } from './WaveFader'

/**
 * The Wave Link detail sheet (canon §08), opened from a channel's icon: a bottom sheet in portrait, a side sheet on
 * the right half in landscape. Its faders send the same `{set}` / `{mute}` input as the tile's; effects send
 * `{chfx:{ch,id}}`. Tapping a mix row's name makes the big fader drive that mix. The faders are gesture-handler ones,
 * so the Modal's content gets its own GestureHandlerRootView (Android needs one per native window).
 */
export function WaveSheet({
  t,
  ch,
  mixes,
  mix,
  step,
  meters,
  onPickMix,
  onClose,
  onInput,
  onStep,
}: {
  t: Theme
  ch: WaveChannel | null
  mixes: WaveMix[]
  mix: string
  step?: number
  meters?: boolean
  onPickMix: (mix: string) => void
  onClose: () => void
  onInput?: (payload: Record<string, unknown>) => void
  onStep?: (strength: 1 | 2) => void
}) {
  const { width: winW, height: winH } = useWindowDimensions()
  const land = winW > winH
  const tx = useTileText()
  const s = ch ? withText(tx, () => waveSheet(ch, mixes, mix, { step, meters })) : null
  const set = (target: string, v: number) => onInput?.({ set: { target, v } })
  const mono = { fontFamily: FONT.monoBold, fontWeight: '700' as const }
  const label = {
    fontFamily: FONT.uiBold,
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 0.7,
    color: t.onVar,
  }
  const sheet = land
    ? {
        position: 'absolute' as const,
        left: '50%' as const,
        right: 0,
        top: 0,
        bottom: 0,
        borderTopLeftRadius: 36,
        borderBottomLeftRadius: 36,
      }
    : { width: '100%' as const, maxHeight: winH - 118, borderTopLeftRadius: 36, borderTopRightRadius: 36 }

  return (
    <Modal
      visible={!!s}
      transparent
      animationType={land ? 'fade' : 'slide'}
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <GestureHandlerRootView style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={tx.close}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.scrim }}
        />
        {s ? (
          <View style={{ ...sheet, backgroundColor: t.s1 }}>
            {land ? null : (
              <View style={{ height: 24, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: t.track }} />
              </View>
            )}
            <ScrollView contentContainerStyle={{ paddingTop: land ? 20 : 4, paddingHorizontal: 22, paddingBottom: 28 }}>
              {/* Header: the channel, what's routed in, close */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                {s.uri ? (
                  <Image source={{ uri: s.uri }} style={{ width: 56, height: 56, borderRadius: 17 }} />
                ) : (
                  <View
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 17,
                      backgroundColor: t.s2,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name={s.glyph} size={31} color={t.on} />
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: FONT.uiBold,
                      fontSize: 22,
                      fontWeight: '800',
                      letterSpacing: -0.6,
                      color: t.on,
                    }}
                  >
                    {s.name}
                  </Text>
                  <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 13, color: t.onVar }}>
                    {s.apps}
                  </Text>
                </View>
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel={tx.close}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: t.s3,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name="close" size={22} color={t.on} />
                </Pressable>
              </View>

              {/* The value, the mix it's for, its status, mute */}
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 18 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                  <Text style={{ ...mono, fontSize: 52, letterSpacing: -4, color: s.muted ? t.onVar : t.on }}>
                    {Math.round(s.v)}
                  </Text>
                  <Text style={{ fontFamily: FONT.uiMed, fontSize: 20, fontWeight: '600', color: t.onVar }}>%</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0, paddingBottom: 4 }}>
                  <Text numberOfLines={1} style={{ ...label, letterSpacing: 0 }}>
                    {s.mixName}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ fontFamily: FONT.uiMed, fontSize: 13, fontWeight: '600', color: t[s.stTone] }}
                  >
                    {s.stT}
                  </Text>
                </View>
                <Pressable
                  onPress={() => onInput?.({ mute: s.target })}
                  accessibilityRole="button"
                  accessibilityLabel={s.muted ? tx.unmuteNamed(s.name) : tx.muteNamed(s.name)}
                  style={{
                    height: 44,
                    paddingLeft: 12,
                    paddingRight: 14,
                    borderRadius: 22,
                    backgroundColor: s.muted ? t.crit : t.s3,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Icon name={s.muted ? 'volume_off' : 'volume_up'} size={20} color={s.muted ? t.onStatus : t.on} />
                  <Text
                    style={{
                      fontFamily: FONT.uiBold,
                      fontSize: 13.5,
                      fontWeight: '700',
                      color: s.muted ? t.onStatus : t.on,
                    }}
                  >
                    {s.muted ? tx.muted : tx.mute}
                  </Text>
                </Pressable>
              </View>

              {/* The 64 pt fader, its scale, presets */}
              <WaveFader
                t={t}
                fd={{ v: s.v, dir: 'h', th: 64, step, muted: s.muted, ticks: 'all', meter: s.meter }}
                label={s.mixName ? `${s.name}, ${s.mixName}` : s.name}
                onChange={(v) => set(s.target, v)}
                onStep={onStep}
                style={{ marginTop: 44, height: 64 }}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                {['0', '50', '100'].map((x) => (
                  <Text key={x} style={{ ...mono, fontSize: 12, color: x === '100' ? t.on : t.onVar }}>
                    {x}
                  </Text>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 3, marginTop: 14 }}>
                {s.presets.map((p, i) => (
                  <Pressable
                    key={p.v}
                    accessibilityRole="button"
                    accessibilityLabel={tx.pct(p.v)}
                    aria-selected={p.on}
                    onPress={() => {
                      onStep?.(p.v === 0 || p.v === 100 ? 2 : 1)
                      set(s.target, p.v)
                    }}
                    style={{
                      flex: p.on ? 1.4 : 1,
                      height: 50,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: p.on ? t.primary : t.s2,
                      borderRadius: 8,
                      ...(p.on || i === 0 ? { borderTopLeftRadius: 25, borderBottomLeftRadius: 25 } : {}),
                      ...(p.on || i === 4 ? { borderTopRightRadius: 25, borderBottomRightRadius: 25 } : {}),
                    }}
                  >
                    <Text style={{ ...mono, fontSize: 14.5, color: p.on ? t.onPrimary : t.on }}>{p.v}</Text>
                  </Pressable>
                ))}
              </View>

              {/* A row per mix */}
              <Text style={{ ...label, marginTop: 22, marginBottom: 8 }}>{tx.inEachMix}</Text>
              <View style={{ gap: 6 }}>
                {s.rows.map((r) => (
                  <View
                    key={r.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      height: 60,
                      paddingLeft: 8,
                      paddingRight: 10,
                      borderRadius: r.on ? 16 : 30,
                      backgroundColor: r.on ? t.s2 : 'transparent',
                    }}
                  >
                    <Pressable
                      onPress={() => onPickMix(r.id)}
                      accessibilityRole="button"
                      aria-selected={r.on}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, width: 118 }}
                    >
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 11,
                          backgroundColor: t.pc,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon name={r.glyph} size={20} color={t.onPc} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          numberOfLines={1}
                          style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.on }}
                        >
                          {r.name}
                        </Text>
                        <Text style={{ ...mono, fontSize: 12, color: r.muted ? t.crit : t.onVar }}>{r.vt}</Text>
                      </View>
                    </Pressable>
                    <WaveFader
                      t={t}
                      fd={{ v: r.v, dir: 'h', th: 28, step, muted: r.muted, ticks: 'major' }}
                      label={r.name}
                      onChange={(v) => set(r.target, v)}
                      onStep={onStep}
                      style={{ flex: 1, height: 28 }}
                    />
                    <Pressable
                      onPress={() => onInput?.({ mute: r.target })}
                      accessibilityRole="button"
                      accessibilityLabel={r.muted ? tx.unmuteNamed(r.name) : tx.muteNamed(r.name)}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: r.muted ? t.crit : t.s3,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name={r.muted ? 'volume_off' : 'volume_up'} size={19} color={r.muted ? t.onStatus : t.on} />
                    </Pressable>
                  </View>
                ))}
              </View>

              {/* The apps routed in */}
              {ch?.apps.length ? (
                <>
                  <Text style={{ ...label, marginTop: 22, marginBottom: 8 }}>{tx.appsInChannel}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {ch.apps.map((a) => (
                      <View
                        key={a}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                          height: 36,
                          paddingLeft: 4,
                          paddingRight: 12,
                          borderRadius: 18,
                          backgroundColor: t.s2,
                        }}
                      >
                        <View
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 14,
                            backgroundColor: t.pc,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{ fontFamily: FONT.uiBold, fontSize: 13, fontWeight: '700', color: t.onPc }}>
                            {a[0]}
                          </Text>
                        </View>
                        <Text style={{ fontFamily: FONT.uiMed, fontSize: 13, fontWeight: '600', color: t.on }}>
                          {a}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}

              {/* Effects */}
              <Text style={{ ...label, marginTop: 22, marginBottom: 8 }}>{tx.effectsCaps}</Text>
              {s.fx.length ? (
                <View style={{ gap: 6 }}>
                  {s.fx.map((f) => (
                    <View
                      key={f.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        height: 52,
                        paddingHorizontal: 14,
                        borderRadius: 16,
                        backgroundColor: t.s2,
                      }}
                    >
                      <Text style={{ flex: 1, fontFamily: FONT.uiBold, fontSize: 14, fontWeight: '700', color: t.on }}>
                        {f.name}
                      </Text>
                      <Switch t={t} active={f.on} onValueChange={() => onInput?.({ chfx: { ch: ch?.id, id: f.id } })} />
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={{ fontFamily: FONT.ui, fontSize: 13, color: t.onVar }}>{tx.noEffects}</Text>
              )}
            </ScrollView>
          </View>
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  )
}
