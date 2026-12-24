// RN twin of web/components/files — PathField, DropArea. A phone has no file
// drag-and-drop: the drop states are driven by props (`dragOver` / `state`) and Browse / onClick open the platform
// picker.
import { Pressable, Text, View } from 'react-native'
import { clamp, type Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, mono, pstate, ui, useT } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

function ErrLine({ t, children }: { t: Theme; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon name="error" filled size={15} color={t.crit} />
      <Text style={{ ...ui(400), fontSize: 12, color: t.crit }}>{children}</Text>
    </View>
  )
}

/** Path field: a 44px pill (folder glyph + path) + a 44px Browse square. */
export function PathField({
  value,
  placeholder = 'Choose a folder',
  glyph = 'folder',
  error,
  dragOver,
  onBrowse,
  labels = {},
  t: tp,
  ...box
}: {
  value: string
  placeholder?: string
  glyph?: string
  error?: string
  dragOver?: boolean
  onBrowse?: () => void
  /** Texts (i18n), as on the DOM field. */
  labels?: { browse?: string; drop?: string }
  /** Web DOM only — accepted for API parity, unused on RN (no file drag-and-drop). */
  onDropPath?: (path: string) => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const over = !!dragOver
  const browseLabel = labels.browse ?? 'Browse'
  return (
    <View {...handleProps(box)} style={[{ gap: 7, alignSelf: 'stretch' }, boxStyle(box)]}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View
          style={{
            flex: 1,
            minWidth: 0,
            height: 44,
            borderRadius: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingLeft: 10,
            paddingRight: 12,
            backgroundColor: over ? t.pc : t.s2,
            borderWidth: over ? 1.5 : 2,
            borderStyle: over ? 'dashed' : 'solid',
            borderColor: over ? t.primary : error ? t.crit : 'transparent',
          }}
        >
          <Icon name={glyph} filled size={20} color={error ? t.crit : t.onVar} />
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              minWidth: 0,
              ...(value ? mono(400) : ui(400)),
              fontSize: value ? 12.5 : 14,
              color: value ? t.on : t.onVar,
            }}
          >
            {over ? (labels.drop ?? 'Drop it here') : value || placeholder}
          </Text>
        </View>
        <Pressable
          {...a11yProps({ label: browseLabel })}
          onPress={onBrowse}
          style={(s) => ({
            width: 44,
            height: 44,
            borderRadius: 14,
            backgroundColor: pstate(s).hovered ? t.primary : t.s3,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          {(s) => <Icon name="folder_open" size={21} color={pstate(s).hovered ? t.onPrimary : t.on} />}
        </Pressable>
      </View>
      {error ? <ErrLine t={t}>{error}</ErrLine> : null}
    </View>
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
  labels = {},
  t: tp,
  ...box
}: {
  state?: DropState
  title?: string
  sub?: React.ReactNode
  progress?: number
  /** Web DOM only — accepted for API parity, unused on RN. */
  onFiles?: (files: FileList) => void
  onClick?: () => void
  /** Texts (i18n), as on the DOM drop area. */
  labels?: { title?: string; over?: string; browse?: string }
  t?: Theme
} & StyleProps) {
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
  const ic = DROP_ICON[s]
  const head = title ?? (s === 'over' ? (labels.over ?? 'Release to drop') : (labels.title ?? 'Drop files here'))
  const subText =
    sub ?? (s === 'idle' ? <Text style={{ ...ui(700), color: t.primary }}>{labels.browse ?? 'or browse'}</Text> : null)
  return (
    <Pressable
      {...a11yProps({ label: head, state: { busy: s === 'uploading' } }, s === 'disabled')}
      disabled={s === 'disabled'}
      onPress={onClick}
      {...handleProps(box)}
      style={[
        {
          height: 150,
          borderRadius: 22,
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
        },
        boxStyle(box),
      ]}
    >
      {ic ? (
        <Icon
          name={ic}
          filled={s === 'success' || s === 'error'}
          size={s === 'over' ? 32 : 30}
          color={dropIconColor(t, s)}
        />
      ) : null}
      <Text style={{ ...ui(700), fontSize: s === 'uploading' ? 13.5 : 14.5, color: c.fg, textAlign: 'center' }}>
        {head}
      </Text>
      {s === 'uploading' ? (
        <>
          <View
            style={{
              alignSelf: 'stretch',
              height: 6,
              borderRadius: 3,
              backgroundColor: t.track,
              overflow: 'hidden',
              marginTop: 6,
            }}
          >
            <View
              style={{
                height: '100%',
                width: `${clamp(progress * 100, 0, 100)}%`,
                borderRadius: 3,
                backgroundColor: t.primary,
              }}
            />
          </View>
          <Text style={{ ...mono(400), fontSize: 12, color: t.onVar }}>{Math.round(progress * 100)}%</Text>
        </>
      ) : subText ? (
        <Text style={{ ...ui(400), fontSize: 12, color: s === 'over' ? c.fg : t.onVar, textAlign: 'center' }}>
          {subText}
        </Text>
      ) : null}
    </Pressable>
  )
}
