// RN twin of web/components/breadcrumbs — Breadcrumbs.
import { useLabels } from '@vessel-ui/core/react'
import { Pressable, Text, View } from 'react-native'
import type { Theme, LabelsOf } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, isRtl, pstate, ui, useT, rad, px, sized } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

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
    <View
      {...handleProps(box)}
      style={[sized(t, { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }), boxStyle(box)]}
    >
      <Pressable
        {...a11yProps({ label: labels.back }, !canBack)}
        disabled={!canBack}
        onPress={onBack}
        style={(s) =>
          sized(t, {
            width: 32,
            height: 32,
            borderRadius: rad(t, 16),
            backgroundColor: canBack && pstate(s).hovered ? t.s3 : t.s2,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: canBack ? 1 : 0.4,
          })
        }
      >
        <Icon name={isRtl() ? 'chevron_right' : 'chevron_left'} size={px(t, 20)} color={t.on} />
      </Pressable>
      {parts.map((p, k) => {
        const cur = p.i === path.length - 1
        return (
          <View key={`${p.label}-${k}`} style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 6 })}>
            {k > 0 ? <Text style={sized(t, { ...ui(400), fontSize: 14, color: t.onVar, opacity: 0.6 })}>/</Text> : null}
            <Pressable
              {...(cur || p.ellipsis ? { accessibilityRole: 'text' as const } : a11yProps({ role: 'link' }))}
              disabled={cur || p.ellipsis}
              onPress={() => onNavigate?.(p.i)}
            >
              {(s) => (
                <Text
                  numberOfLines={1}
                  style={sized(t, {
                    ...ui(cur ? 700 : 500),
                    fontSize: 14,
                    color: cur ? t.on : pstate(s).hovered ? t.primary : t.onVar,
                    textDecorationLine: !cur && pstate(s).hovered ? 'underline' : 'none',
                  })}
                >
                  {p.label}
                </Text>
              )}
            </Pressable>
          </View>
        )
      })}
      {onDeeper ? (
        <Pressable {...a11yProps()} onPress={onDeeper} style={sized(t, { marginStart: 8 })}>
          <Text style={sized(t, { ...ui(700), fontSize: 12, color: t.primary })}>{labels.deeper}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}
