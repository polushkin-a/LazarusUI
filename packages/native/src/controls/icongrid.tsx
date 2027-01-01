// RN twin of web/components/icongrid — IconGrid.
import { useControlled, useLabels } from '@unspoken/vessel-ui-core/react'
import { useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import type { Theme, LabelsOf } from '@unspoken/vessel-ui-core'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, type PState, pstate, useT, rad, px, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import type { StyleProps } from '../system'

/** An icon to pick: a registered name, with words for it in the language of the app. */
export interface IconGridOption {
  name: string
  /** The cell's accessible name. */
  label: string
}

const GAP = 8

/** IconGrid: 6 square cells; rest r12 → selected r14 (--vsl-pc + 2px --vsl-primary ring); a dashed upload cell. */
export function IconGrid({
  icons,
  value: valueProp,
  defaultValue = '',
  onChange,
  onUpload,
  labels: own,
  disabledIcons,
  disabled,
  image,
  columns = 6,
  iconSize,
  t: tp,
  ...frame
}: {
  /** Registered icons. The name is the cell's value; its accessible name too, unless a `label` is given. */
  icons: (string | IconGridOption)[]
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled grid. */
  value?: string
  defaultValue?: string
  /** Fires with the picked icon's name. */
  onChange?: (n: string) => void
  /** Adds a dashed trailing "upload" cell. */
  onUpload?: () => void
  /** `upload` names the upload cell. */
  labels?: LabelsOf<'iconGrid'>
  disabledIcons?: string[]
  disabled?: boolean
  /** A leading image cell (e.g. the app's own icon), selected on its own flag. */
  image?: { src: string; title: string; selected: boolean; onSelect: () => void }
  /** Cells per row (default 6). */
  columns?: number
  /** Glyph size in points. Default 22 (scaled). */
  iconSize?: number
  t?: Theme
} & ControlFrameProps &
  StyleProps) {
  const labels = useLabels('iconGrid', own)
  const t = useT(tp)
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const [w, setW] = useState(0)
  // A point less: a browser rounds the width it reports, and a row that is a hair too wide loses its last cell.
  const cell = w ? (w - 1 - px(t, GAP) * (columns - 1)) / columns : 0
  // One choice in the group: a selected image cell outranks the value, so no glyph shows as checked beside it.
  const picked = image?.selected ? undefined : value
  const look =
    (sel: boolean, off?: boolean) =>
    ({ hovered }: Pick<PState, 'hovered'>) =>
      ({
        width: cell,
        height: cell,
        borderRadius: px(t, rad(t, sel ? 14 : 12)),
        backgroundColor: sel ? t.pc : !off && hovered ? t.s3 : t.s2,
        borderWidth: sel ? 2 : 0,
        borderColor: t.primary,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: off && !disabled ? 0.4 : 1,
      }) as const
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle, style, a11y }) => (
        <View
          accessibilityRole="radiogroup"
          {...ariaState({ disabled: !!disabled })}
          {...a11y}
          {...handle}
          style={[{ alignSelf: 'stretch', opacity: disabled ? 0.4 : 1 }, style]}
        >
          {/* the cells fill this row, whatever padding or border the caller puts on the root */}
          <View
            onLayout={(e) => setW(e.nativeEvent.layout.width)}
            style={sized(t, { flexDirection: 'row', flexWrap: 'wrap', gap: GAP })}
          >
            {cell > 0 && image ? (
              <Pressable
                {...a11yProps({ role: 'radio', label: image.title, state: { checked: image.selected } }, disabled)}
                disabled={disabled}
                onPress={image.onSelect}
                style={(s) => look(image.selected, disabled)(pstate(s))}
              >
                <Image
                  source={{ uri: image.src }}
                  resizeMode="contain"
                  style={sized(t, { width: 30, height: 30, borderRadius: rad(t, 8) })}
                />
              </Pressable>
            ) : null}
            {cell > 0 &&
              icons.map((i) => {
                const { name, label } = typeof i === 'string' ? { name: i, label: i } : i
                const sel = name === picked
                const off = disabled || disabledIcons?.includes(name)
                return (
                  <Pressable
                    key={name}
                    {...a11yProps({ role: 'radio', label, state: { checked: sel } }, off)}
                    disabled={off}
                    onPress={() => sel || setValue(name)}
                    style={(s) => look(sel, off)(pstate(s))}
                  >
                    <Icon
                      name={name}
                      filled={sel}
                      size={iconSize ?? px(t, 22)}
                      color={sel ? t.onPc : off ? t.onVar : t.on}
                    />
                  </Pressable>
                )
              })}
            {cell > 0 && onUpload ? (
              <Pressable
                {...a11yProps({ label: labels.upload }, disabled)}
                disabled={disabled}
                onPress={onUpload}
                style={(s) => ({
                  width: cell,
                  height: cell,
                  borderRadius: px(t, rad(t, 12)),
                  borderWidth: 1.5,
                  borderStyle: 'dashed',
                  borderColor: pstate(s).hovered ? t.primary : t.outline,
                  alignItems: 'center',
                  justifyContent: 'center',
                })}
              >
                {(s) => <Icon name="add_photo_alternate" size={px(t, 22)} color={pstate(s).hovered ? t.on : t.onVar} />}
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
    </ControlFrame>
  )
}
