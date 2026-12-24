// RN twin of web/components/groups — ConnectedGroup, ScrollableTabs, Breadcrumbs, FloatingTabBar
//.
import { useLabels } from '@vessel-ui/core/react'
import { useRef, useState } from 'react'
import { Pressable, ScrollView, type ScrollViewInstance, Text, View } from 'react-native'
import type { Theme, LabelsOf } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, pstate, Squish, ui, useT, rad } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

export interface GroupOption {
  value: string
  label: string
  disabled?: boolean
}

/** Connected group: h52, 3px gaps, inner r8 / outer r26; the selected member grows (flex 1.45), turns --vsl-primary,
 * rounds fully and shows a check. */
export function ConnectedGroup({
  options,
  value,
  onChange,
  disabled,
  t: tp,
  ...box
}: {
  options: GroupOption[]
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const last = options.length - 1
  return (
    <View
      accessibilityRole="radiogroup"
      {...handleProps(box)}
      style={[{ flexDirection: 'row', gap: 3, alignSelf: 'stretch', opacity: disabled ? 0.4 : 1 }, boxStyle(box)]}
    >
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
            a11y={{ role: 'radio', state: { checked: sel } }}
            onPress={() => onChange(o.value)}
            style={({ pressed, hovered }) => ({
              flex: sel ? 1.45 : 1,
              minWidth: 0,
              height: 52,
              borderTopLeftRadius: rad(t, sel ? 26 : pressed ? 12 : outerL),
              borderBottomLeftRadius: rad(t, sel ? 26 : pressed ? 12 : outerL),
              borderTopRightRadius: rad(t, sel ? 26 : pressed ? 12 : outerR),
              borderBottomRightRadius: rad(t, sel ? 26 : pressed ? 12 : outerR),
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

function ArrowBtn({
  t,
  side,
  label,
  onPress,
}: {
  t: Theme
  side: 'left' | 'right'
  label: string
  onPress: () => void
}) {
  return (
    <Pressable
      {...a11yProps({ label })}
      onPress={onPress}
      style={{
        position: 'absolute',
        [side]: 3,
        top: 3,
        zIndex: 2,
        width: 32,
        height: 32,
        borderRadius: rad(t, 16),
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
  labels: own,
  t: tp,
  ...box
}: {
  options: CatOption[]
  value: string
  onChange: (v: string) => void
  /** Its texts. */
  labels?: LabelsOf<'scrollableTabs'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('scrollableTabs', own)
  const t = useT(tp)
  const ref = useRef<ScrollViewInstance>(null)
  const x = useRef(0)
  const dims = useRef({ view: 0, content: 0 })
  const [ends, setEnds] = useState({ l: false, r: false })
  const sync = () => {
    const { view, content } = dims.current
    setEnds({ l: x.current > 4, r: x.current < content - view - 4 })
  }
  const nudge = (d: number) => ref.current?.scrollTo({ x: Math.max(0, x.current + d), animated: true })
  return (
    <View
      {...handleProps(box)}
      style={[
        { position: 'relative', borderRadius: rad(t, 20), backgroundColor: t.s2, alignSelf: 'stretch' },
        boxStyle(box),
      ]}
    >
      {ends.l ? <ArrowBtn t={t} side="left" label={labels.scrollBack} onPress={() => nudge(-160)} /> : null}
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
        accessibilityRole="tablist"
        contentContainerStyle={{ padding: 3, gap: 4 }}
      >
        {options.map((o) => {
          const sel = o.value === value
          return (
            <Pressable
              key={o.value}
              {...a11yProps({ role: 'tab', state: { selected: sel } })}
              onPress={() => onChange(o.value)}
              style={(s) => ({
                height: 32,
                paddingHorizontal: 12,
                borderRadius: rad(t, 16),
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
      {ends.r ? <ArrowBtn t={t} side="right" label={labels.scrollForward} onPress={() => nudge(160)} /> : null}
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
  labels: own,
  t: tp,
  ...box
}: {
  path: string[]
  onNavigate?: (i: number) => void
  onBack?: () => void
  canBack?: boolean
  collapse?: boolean
  onDeeper?: () => void
  /** Its texts. */
  labels?: LabelsOf<'breadcrumbs'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('breadcrumbs', own)
  const t = useT(tp)
  const parts: { label: string; i: number; ellipsis?: boolean }[] =
    collapse && path.length > 3
      ? [
          { label: path[0] as string, i: 0 },
          { label: '…', i: -1, ellipsis: true },
          { label: path[path.length - 1] as string, i: path.length - 1 },
        ]
      : path.map((label, i) => ({ label, i }))
  return (
    <View {...handleProps(box)} style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, boxStyle(box)]}>
      <Pressable
        {...a11yProps({ label: labels.back }, !canBack)}
        disabled={!canBack}
        onPress={onBack}
        style={(s) => ({
          width: 32,
          height: 32,
          borderRadius: rad(t, 16),
          backgroundColor: canBack && pstate(s).hovered ? t.s3 : t.s2,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: canBack ? 1 : 0.4,
        })}
      >
        <Icon name="chevron_left" size={20} color={t.on} />
      </Pressable>
      {parts.map((p, k) => {
        const cur = p.i === path.length - 1
        return (
          <View key={`${p.label}-${k}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {k > 0 ? <Text style={{ ...ui(400), fontSize: 14, color: t.onVar, opacity: 0.6 }}>/</Text> : null}
            <Pressable
              {...(cur || p.ellipsis ? { accessibilityRole: 'text' as const } : a11yProps({ role: 'link' }))}
              disabled={cur || p.ellipsis}
              onPress={() => onNavigate?.(p.i)}
            >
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
        <Pressable {...a11yProps()} onPress={onDeeper} style={{ marginLeft: 8 }}>
          <Text style={{ ...ui(700), fontSize: 12, color: t.primary }}>{labels.deeper}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

// FloatingTabBar lives in ./floatbar.
