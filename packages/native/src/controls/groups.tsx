// RN twin of web/components/groups — ConnectedGroup, ScrollableTabs, Breadcrumbs, FloatingTabBar
// (canon: Ref - Components §02 connected group, §03 scrollable / floating tabs, §15 breadcrumbs).
import { useRef, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import type { Theme } from '@lazarus-ui/core'
import { Icon } from '../icons/Icon'
import { pstate, Squish, ui, useT } from './base'

export interface GroupOption {
  value: string
  label: string
  disabled?: boolean
}

/** Connected group: h52, 3px gaps, inner r8 / outer r26; the selected member grows (flex 1.45), turns --primary,
 * rounds fully and shows a check. */
export function ConnectedGroup({
  options,
  value,
  onChange,
  disabled,
  t: tp,
}: {
  options: GroupOption[]
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  t?: Theme
}) {
  const t = useT(tp)
  const last = options.length - 1
  return (
    <View style={{ flexDirection: 'row', gap: 3, alignSelf: 'stretch', opacity: disabled ? 0.4 : 1 }}>
      {options.map((o, i) => {
        const sel = o.value === value
        const outerL = i === 0 ? 26 : 8
        const outerR = i === last ? 26 : 8
        const fg = sel ? t.onPrimary : t.on
        return (
          <Squish
            key={o.value}
            scale={0.96}
            disabled={disabled || o.disabled}
            onPress={() => onChange(o.value)}
            wrap={{ flex: sel ? 1.45 : 1, minWidth: 0 }}
            style={({ pressed, hovered }) => ({
              height: 52,
              borderTopLeftRadius: sel ? 26 : pressed ? 12 : outerL,
              borderBottomLeftRadius: sel ? 26 : pressed ? 12 : outerL,
              borderTopRightRadius: sel ? 26 : pressed ? 12 : outerR,
              borderBottomRightRadius: sel ? 26 : pressed ? 12 : outerR,
              backgroundColor: sel ? t.primary : hovered ? t.s3 : t.s2,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              opacity: o.disabled ? 0.4 : 1,
            })}
          >
            {sel ? <Icon name="check" size={19} color={fg} /> : null}
            <Text numberOfLines={1} style={{ ...ui(700), fontSize: 14, color: fg }}>
              {o.label}
            </Text>
          </Squish>
        )
      })}
    </View>
  )
}

export interface CatOption {
  value: string
  label: string
  off?: boolean
}

function ArrowBtn({ t, side, onPress }: { t: Theme; side: 'left' | 'right'; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        position: 'absolute',
        [side]: 3,
        top: 3,
        zIndex: 2,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: t.s3,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: t.s2,
        shadowOffset: { width: side === 'left' ? 8 : -8, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 6,
      }}
    >
      <Icon name={side === 'left' ? 'chevron_left' : 'chevron_right'} size={20} color={t.on} />
    </Pressable>
  )
}

/** Scrollable category tabs: a pill track that scrolls sideways, arrows at the ends while there's more. */
export function ScrollableTabs({
  options,
  value,
  onChange,
  t: tp,
}: {
  options: CatOption[]
  value: string
  onChange: (v: string) => void
  t?: Theme
}) {
  const t = useT(tp)
  const ref = useRef<ScrollView>(null)
  const x = useRef(0)
  const dims = useRef({ view: 0, content: 0 })
  const [ends, setEnds] = useState({ l: false, r: false })
  const sync = () => {
    const { view, content } = dims.current
    setEnds({ l: x.current > 4, r: x.current < content - view - 4 })
  }
  const nudge = (d: number) => ref.current?.scrollTo({ x: Math.max(0, x.current + d), animated: true })
  return (
    <View style={{ position: 'relative', borderRadius: 20, backgroundColor: t.s2, alignSelf: 'stretch' }}>
      {ends.l ? <ArrowBtn t={t} side="left" onPress={() => nudge(-160)} /> : null}
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onLayout={(e) => {
          dims.current.view = e.nativeEvent.layout.width
          sync()
        }}
        onContentSizeChange={(w) => {
          dims.current.content = w
          sync()
        }}
        onScroll={(e) => {
          x.current = e.nativeEvent.contentOffset.x
          sync()
        }}
        contentContainerStyle={{ padding: 3, gap: 4 }}
      >
        {options.map((o) => {
          const sel = o.value === value
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              style={(s) => ({
                height: 32,
                paddingHorizontal: 12,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: sel ? t.pc : pstate(s).hovered ? t.s3 : 'transparent',
              })}
            >
              {(s) => {
                const fg = sel ? t.onPc : pstate(s).hovered ? t.on : t.onVar
                return (
                  <>
                    <Text style={{ ...ui(sel ? 700 : 600), fontSize: 13.5, color: fg }}>{o.label}</Text>
                    {o.off ? <Icon name="power_settings_new" size={14} color={fg} /> : null}
                  </>
                )
              }}
            </Pressable>
          )
        })}
      </ScrollView>
      {ends.r ? <ArrowBtn t={t} side="right" onPress={() => nudge(160)} /> : null}
    </View>
  )
}

/** Breadcrumbs: a 32 back square (dim at the root), muted crumbs, the current one bold, a collapsed middle "…". */
export function Breadcrumbs({
  path,
  onNavigate,
  onBack,
  canBack = true,
  collapse,
  onDeeper,
  t: tp,
}: {
  path: string[]
  onNavigate?: (i: number) => void
  onBack?: () => void
  canBack?: boolean
  collapse?: boolean
  onDeeper?: () => void
  t?: Theme
}) {
  const t = useT(tp)
  const parts: { label: string; i: number; ellipsis?: boolean }[] =
    collapse && path.length > 3
      ? [
          { label: path[0], i: 0 },
          { label: '…', i: -1, ellipsis: true },
          { label: path[path.length - 1], i: path.length - 1 },
        ]
      : path.map((label, i) => ({ label, i }))
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Pressable
        disabled={!canBack}
        onPress={onBack}
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: t.s2,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: canBack ? 1 : 0.4,
        }}
      >
        {(s) => <Icon name="chevron_left" size={20} color={canBack && pstate(s).hovered ? t.on : t.onVar} />}
      </Pressable>
      {parts.map((p, k) => {
        const cur = p.i === path.length - 1
        return (
          <View key={`${p.label}-${k}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {k > 0 ? <Text style={{ ...ui(400), fontSize: 14, color: t.onVar, opacity: 0.6 }}>/</Text> : null}
            <Pressable disabled={cur || p.ellipsis} onPress={() => onNavigate?.(p.i)}>
              {(s) => (
                <Text
                  numberOfLines={1}
                  style={{
                    ...ui(cur ? 700 : 500),
                    fontSize: 14,
                    color: cur ? t.on : pstate(s).hovered ? t.primary : t.onVar,
                    textDecorationLine: !cur && pstate(s).hovered ? 'underline' : 'none',
                  }}
                >
                  {p.label}
                </Text>
              )}
            </Pressable>
          </View>
        )
      })}
      {onDeeper ? (
        <Pressable onPress={onDeeper} style={{ marginLeft: 8 }}>
          <Text style={{ ...ui(700), fontSize: 12, color: t.primary }}>open next ›</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

/** Floating tab bar: an --s3 pill (64·r32); the selected tab expands to --pc with its label. */
export function FloatingTabBar({
  items,
  value,
  onChange,
  t: tp,
}: {
  items: { value: string; label: string; icon: string; disabled?: boolean }[]
  value: string
  onChange: (v: string) => void
  t?: Theme
}) {
  const t = useT(tp)
  return (
    <View
      style={{
        height: 64,
        padding: 6,
        borderRadius: 32,
        backgroundColor: t.s3,
        flexDirection: 'row',
        gap: 4,
        alignSelf: 'flex-start',
      }}
    >
      {items.map((it) => {
        const sel = it.value === value
        const fg = sel ? t.onPc : t.onVar
        return (
          <Pressable
            key={it.value}
            disabled={it.disabled}
            onPress={() => onChange(it.value)}
            style={(s) => ({
              height: 52,
              borderRadius: 26,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              backgroundColor: sel ? t.pc : pstate(s).hovered ? t.s2 : 'transparent',
              paddingHorizontal: sel ? 18 : 0,
              width: sel ? undefined : 56,
              opacity: it.disabled ? 0.4 : 1,
            })}
          >
            <Icon name={it.icon} size={23} color={fg} />
            {sel ? <Text style={{ ...ui(700), fontSize: 14, color: fg }}>{it.label}</Text> : null}
          </Pressable>
        )
      })}
    </View>
  )
}
