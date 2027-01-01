// RN twin of web/components/breadcrumbs — Breadcrumbs.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { Theme, LabelsOf } from '@unspoken/vessel-ui-core'
import { Icon } from '../icons/Icon'
import { a11yProps, isRtl, isText, pstate, ui, useT, rad, px, sized } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** Breadcrumbs: a 32 back square (dim at the root), muted crumbs, the current one bold, a collapsed middle "…". */
export function Breadcrumbs({
  path,
  onNavigate,
  onBack,
  canBack = true,
  collapse,
  separator = '/',
  labels: own,
  t: tp,
  ...box
}: {
  /** The trail, root first. */
  path: string[]
  /** A crumb was pressed (its index). Without this the crumbs are plain text. */
  onNavigate?: (i: number) => void
  /** Adds the back square that calls this. */
  onBack?: () => void
  /** Dim the back square at the root. */
  canBack?: boolean
  /** Collapse the middle to "…" when longer than 3. */
  collapse?: boolean
  /** Stands between crumbs (default `/`). */
  separator?: ReactNode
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
      {onBack ? (
        <Pressable
          {...a11yProps({ label: labels.back }, !canBack)}
          disabled={!canBack}
          hitSlop={6}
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
      ) : null}
      {parts.map((p, k) => {
        const cur = p.i === path.length - 1
        const plain = cur || p.ellipsis || !onNavigate
        return (
          <View key={`${p.label}-${k}`} style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 6 })}>
            {k > 0 ? (
              <View aria-hidden>
                {isText(separator) ? (
                  <Text style={sized(t, { ...ui(400), fontSize: 14, color: t.onVar, opacity: 0.6 })}>{separator}</Text>
                ) : (
                  separator
                )}
              </View>
            ) : null}
            <Pressable
              {...(plain ? { accessibilityRole: 'text' as const } : a11yProps({ role: 'link' }))}
              disabled={plain}
              hitSlop={{ top: 12, bottom: 12, left: 3, right: 3 }}
              onPress={() => onNavigate?.(p.i)}
            >
              {(s) => (
                <Text
                  numberOfLines={1}
                  style={sized(t, {
                    ...ui(cur ? 700 : 500),
                    fontSize: 14,
                    color: cur ? t.on : !plain && pstate(s).hovered ? t.primary : t.onVar,
                    textDecorationLine: !plain && pstate(s).hovered ? 'underline' : 'none',
                  })}
                >
                  {p.label}
                </Text>
              )}
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}
