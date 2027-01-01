// RN twins of web/components/popover and menubutton — Popover, MenuButton.
import type { ReactNode } from 'react'
import { ScrollView, type ScrollViewInstance, Text } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { isText, ui, useT, rad, px, sized } from './base'
import { type PopupProps, Popup } from './overlay'
import { Menu, type MenuProps } from './menu'
import { boxStyle, type HandleProps, handleProps, type StyleProps } from '../system'

const shadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 14 },
  shadowOpacity: 0.28,
  shadowRadius: 18,
  elevation: 10,
}

/** Popover: a card that opens next to its trigger, for a small form, a filter, details. It scrolls when it is taller
 * than the room there is. `style` and the layout props go on the card. */
export function Popover({
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  side,
  align,
  offset,
  children,
  title,
  'aria-label': label,
  t: tp,
  ...box
}: PopupProps & {
  /** What is in it; a function gets `close`, for a button that closes the popover. */
  children: ReactNode | ((close: () => void) => ReactNode)
  /** A heading, which also names the popover. */
  title?: string
  /** Names a popover without a `title`. */
  'aria-label'?: string
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <Popup {...{ trigger, open, defaultOpen, onOpenChange, side, align, offset }}>
      {(close, room) => {
        const content = typeof children === 'function' ? children(close) : children
        const { padding = px(t, 16), ...own } = boxStyle(box)
        return (
          <ScrollView
            {...(handleProps(box) as HandleProps<ScrollViewInstance>)}
            role="group"
            aria-label={label ?? title}
            keyboardShouldPersistTaps="handled"
            style={[
              {
                flexGrow: 0,
                maxWidth: px(t, 360),
                maxHeight: room,
                borderRadius: px(t, rad(t, 20)),
                borderWidth: 1,
                borderColor: t.outline,
                backgroundColor: t.s1,
                ...shadow,
              },
              own,
            ]}
            contentContainerStyle={{ padding }}
          >
            {title ? (
              <Text
                accessibilityRole="header"
                style={sized(t, { ...ui(700), fontSize: 15, letterSpacing: -0.15, color: t.on, marginBottom: 10 })}
              >
                {title}
              </Text>
            ) : null}
            {isText(content) ? (
              <Text style={sized(t, { ...ui(400), fontSize: 14, lineHeight: 20, color: t.on })}>{content}</Text>
            ) : (
              content
            )}
          </ScrollView>
        )
      }}
    </Popup>
  )
}

/** A menu that scrolls when it is taller than `room`. */
export const ScrolledMenu = ({ room, t, ...menu }: MenuProps & { room: number; t: Theme }) => (
  <ScrollView style={{ flexGrow: 0, maxHeight: room, borderRadius: px(t, rad(t, 18)), overflow: 'visible' }}>
    <Menu t={t} {...menu} />
  </ScrollView>
)

/** MenuButton: a button that opens a Menu next to it. Picking an item closes it. `style` and the layout props go on
 * the menu. */
export function MenuButton({
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  side,
  align,
  offset,
  items,
  t: tp,
  ...box
}: PopupProps & Omit<MenuProps, 'onClose'>) {
  const t = useT(tp)
  return (
    <Popup {...{ trigger, open, defaultOpen, onOpenChange, side, align, offset }}>
      {(close, room) => <ScrolledMenu items={items} room={room} onClose={close} t={t} {...box} />}
    </Popup>
  )
}
