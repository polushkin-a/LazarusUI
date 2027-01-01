// RN twin of web/components/files — PathField, DropArea. A phone has no file
// drag-and-drop: the drop states are driven by props (`dragOver` / `state`) and Browse / onClick open the platform
// picker.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import { Pressable, Text, View } from 'react-native'
import type { Theme, LabelsOf } from '@unspoken/vessel-ui-core'
import { percent } from '@unspoken/vessel-ui-core/internal'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, mono, pstate, ui, useT, rad, px, sized } from './base'
import { ControlFrame, type ControlFrameProps, ring } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** Path field: a 44px pill (folder glyph + path) + a 44px Browse square. */
export function PathField({
  value,
  placeholder,
  icon = 'folder',
  dragOver,
  onBrowse,
  disabled,
  labels: own,
  onDropPath: _,
  t: tp,
  ...frame
}: {
  value: string
  placeholder?: string
  /** Default `folder`. */
  icon?: IconSource
  dragOver?: boolean
  /** Opens your picker. Omit to hide the button. */
  onBrowse?: () => void
  disabled?: boolean
  /** Its texts. */
  labels?: LabelsOf<'pathField'>
  /** Web DOM only — accepted for API parity, unused on RN (no file drag-and-drop). */
  onDropPath?: (name: string, file: File) => void
  t?: Theme
} & ControlFrameProps &
  StyleProps) {
  const labels = useLabels('pathField', own)
  const t = useT(tp)
  const over = !!dragOver && !disabled
  const { error } = frame
  const name = frame['aria-label'] ?? frame.label
  return (
    // Framed whether it has an `error` now or not.
    <ControlFrame t={t} props={{ ...frame, error }}>
      {({ handle, style, a11y }) => (
        <View {...handle} style={[sized(t, { flexDirection: 'row', gap: 8, opacity: disabled ? 0.45 : 1 }), style]}>
          <View
            accessible
            {...a11y}
            accessibilityLabel={[name, value || (placeholder ?? labels.placeholder)].filter(Boolean).join(', ')}
            style={sized(t, {
              flex: 1,
              minWidth: 0,
              minHeight: 44,
              borderRadius: rad(t, 14),
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              backgroundColor: over ? t.pc : t.s2,
              borderStyle: over ? 'dashed' : 'solid',
              ...ring(t, over ? t.primary : error && t.crit, 10, 12),
            })}
          >
            <Icon name={icon} filled size={px(t, 20)} color={error ? t.crit : t.onVar} />
            <Text
              numberOfLines={1}
              style={sized(t, {
                flex: 1,
                minWidth: 0,
                ...(value ? mono(400) : ui(400)),
                fontSize: value ? 12.5 : 14,
                color: value ? t.on : t.onVar,
              })}
            >
              {over ? labels.drop : value || (placeholder ?? labels.placeholder)}
            </Text>
          </View>
          {onBrowse ? (
            <Pressable
              {...a11yProps({ label: name ? `${labels.browse}, ${name}` : labels.browse }, disabled)}
              disabled={disabled}
              onPress={onBrowse}
              style={(s) =>
                sized(t, {
                  width: 44,
                  minHeight: 44,
                  borderRadius: rad(t, 14),
                  backgroundColor: !disabled && pstate(s).hovered ? t.primary : t.s3,
                  alignItems: 'center',
                  justifyContent: 'center',
                })
              }
            >
              {(s) => (
                <Icon name="folder_open" size={px(t, 21)} color={!disabled && pstate(s).hovered ? t.onPrimary : t.on} />
              )}
            </Pressable>
          ) : null}
        </View>
      )}
    </ControlFrame>
  )
}

export type DropState = 'idle' | 'over' | 'uploading' | 'success' | 'error' | 'disabled'
// Icon per state (uploading shows none — the bar carries it); its colour comes from dropIconColor.
const DROP_ICON: Partial<Record<DropState, string>> = {
  idle: 'upload_file',
  over: 'download',
  success: 'check_circle',
  error: 'error',
  disabled: 'upload_file',
}
const dropIconColor = (t: Theme, s: DropState) =>
  s === 'over' ? t.onPc : s === 'success' ? t.ok : s === 'error' ? t.crit : t.onVar

/** Drop area: a 150px dashed zone (state drives border + tint). On RN a tap (`onClick`) opens the picker. */
export function DropArea({
  state,
  title,
  sub,
  progress = 0,
  onClick,
  labels: own,
  t: tp,
  ...box
}: {
  state?: DropState
  title?: string
  sub?: React.ReactNode
  progress?: number
  /** Web DOM only — accepted for API parity, unused on RN. */
  onFiles?: (files: File[]) => void
  /** Web DOM only. */
  onReject?: (files: File[]) => void
  onClick?: () => void
  /** Its texts. */
  labels?: LabelsOf<'dropArea'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('dropArea', own)
  const t = useT(tp)
  const s: DropState = state ?? 'idle'
  const c = {
    idle: { bd: t.outline, bg: 'transparent', fg: t.on },
    over: { bd: t.primary, bg: t.pc, fg: t.onPc },
    uploading: { bd: t.outline, bg: 'transparent', fg: t.on },
    success: { bd: t.ok, bg: t.okC, fg: t.on },
    error: { bd: t.crit, bg: t.critC, fg: t.on },
    disabled: { bd: t.outline, bg: 'transparent', fg: t.on },
  }[s]
  const done = percent(progress) ?? 0
  const ic = DROP_ICON[s]
  const head = title ?? (s === 'over' ? labels.over : labels.title)
  const subText = sub ?? (s === 'idle' ? <Text style={{ ...ui(700), color: t.primary }}>{labels.browse}</Text> : null)
  const off = s === 'disabled' || s === 'uploading'
  return (
    <Pressable
      {...a11yProps({ label: head, state: { busy: s === 'uploading' } }, off)}
      disabled={off}
      onPress={onClick}
      {...handleProps(box)}
      style={[
        sized(t, {
          minHeight: 150,
          paddingVertical: 12,
          borderRadius: rad(t, 22),
          paddingHorizontal: 20,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          backgroundColor: c.bg,
          borderWidth: 2,
          borderStyle: 'dashed',
          borderColor: c.bd,
          opacity: s === 'disabled' ? 0.4 : 1,
          transform: [{ scale: s === 'over' ? 1.02 : 1 }],
          alignSelf: 'stretch',
        }),
        boxStyle(box),
      ]}
    >
      {ic ? (
        <Icon
          name={ic}
          filled={s === 'success' || s === 'error'}
          size={px(t, s === 'over' ? 32 : 30)}
          color={dropIconColor(t, s)}
        />
      ) : null}
      <Text
        style={sized(t, { ...ui(700), fontSize: s === 'uploading' ? 13.5 : 14.5, color: c.fg, textAlign: 'center' })}
      >
        {head}
      </Text>
      {s === 'uploading' ? (
        <>
          <View
            style={sized(t, {
              alignSelf: 'stretch',
              height: 6,
              borderRadius: rad(t, 3),
              backgroundColor: t.track,
              overflow: 'hidden',
              marginTop: 6,
            })}
          >
            <View
              style={sized(t, {
                height: '100%',
                width: `${done}%`,
                borderRadius: rad(t, 3),
                backgroundColor: t.primary,
              })}
            />
          </View>
          <Text style={sized(t, { ...mono(400), fontSize: 12, color: t.onVar })}>{Math.round(done)}%</Text>
        </>
      ) : subText ? (
        <Text style={sized(t, { ...ui(400), fontSize: 12, color: s === 'over' ? c.fg : t.onVar, textAlign: 'center' })}>
          {subText}
        </Text>
      ) : null}
    </Pressable>
  )
}
