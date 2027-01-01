// RN twin of web/components/dialog — Dialog.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { ui, useT, rad, px, sized } from './base'
import { Button } from './buttons'
import { ToastOutlet } from './toastOutlet'
import { useInsets } from '../theme/insets'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** Dialog: a modal with a question — scrim + r28 card, icon chip, title, text, Cancel / confirm. Longer than the screen,
 * its text and content scroll between the title and the buttons. `inline` draws it in place. */
export function Dialog({
  open,
  icon,
  tone = 'primary',
  title,
  text,
  children,
  cancelLabel,
  confirmLabel,
  actions,
  inline,
  dismissible = true,
  onClose,
  onConfirm,
  t: tp,
  ...box
}: {
  open: boolean
  /** Cancel, Android's back and a press on the scrim ask for this; set `open` to false in it. */
  onClose?: () => void
  /** The confirm button. With only one of `onClose` and `onConfirm` the dialog has one button, and that calls it. */
  onConfirm?: () => void
  /** Icon in a chip above the title. */
  icon?: IconSource
  /** `crit`: it destroys something (a red confirm button). Default `primary`. */
  tone?: 'crit' | 'primary'
  title: string
  text?: ReactNode
  /** Free content between the text and the buttons. */
  children?: ReactNode
  /** Default: `labels.dialog` of the VesselProvider, "Cancel" and "OK". Say what happens: "Delete", "Send". */
  cancelLabel?: string
  confirmLabel?: string
  /** Replace the Cancel / Confirm pair with your own buttons. */
  actions?: ReactNode
  inline?: boolean
  /** Close on a press on the scrim. Default true. */
  dismissible?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const labels = useLabels('dialog')
  const crit = tone === 'crit'
  // Something to say, or a step that can't be refused: no second button that would do nothing.
  const two = !onClose === !onConfirm
  const safe = useInsets()
  const clear = {
    paddingTop: Math.max(24, safe.top),
    paddingBottom: Math.max(24, safe.bottom),
    paddingLeft: Math.max(24, safe.left),
    paddingRight: Math.max(24, safe.right),
  }
  const words = text ? (
    <Text style={sized(t, { ...ui(400), fontSize: 13, lineHeight: 19, color: t.onVar })}>{text}</Text>
  ) : null
  const card = (
    // Swallows taps so they don't reach the scrim; the card itself is a container, not a control.
    <Pressable
      accessible={false}
      tabIndex={-1}
      accessibilityViewIsModal
      onPress={() => {}}
      {...handleProps(box)}
      style={[
        sized(t, {
          width: 320,
          maxWidth: '100%',
          ...(inline ? null : { flexShrink: 1 }),
          borderRadius: rad(t, 28),
          backgroundColor: t.s1,
          paddingTop: 22,
          paddingHorizontal: 22,
          paddingBottom: 18,
          gap: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 18 },
          shadowOpacity: 0.3,
          shadowRadius: 22,
          elevation: 12,
        }),
        boxStyle(box),
      ]}
    >
      {icon ? (
        <View
          style={sized(t, {
            width: 40,
            height: 40,
            borderRadius: rad(t, 14),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: crit ? t.critC : t.pc,
          })}
        >
          <Icon name={icon} size={px(t, 21)} filled color={crit ? t.crit : t.onPc} />
        </View>
      ) : null}
      <Text
        accessibilityRole="header"
        style={sized(t, { ...ui(800), fontSize: 18, letterSpacing: -0.36, color: t.on })}
      >
        {title}
      </Text>
      {inline ? (
        <>
          {words}
          {children}
        </>
      ) : words || children ? (
        // Wider than the text by what a focus ring or a border of the content needs.
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={sized(t, { flexGrow: 0, flexShrink: 1, marginHorizontal: -4 })}
          contentContainerStyle={sized(t, { gap: 10, paddingHorizontal: 4 })}
        >
          {words}
          {children}
        </ScrollView>
      ) : null}
      <View
        style={sized(t, {
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 8,
          marginTop: 6,
        })}
      >
        {actions ?? (
          <>
            {two ? (
              <Button variant="text" onClick={onClose} t={t}>
                {cancelLabel ?? labels.cancel}
              </Button>
            ) : null}
            <Button variant={crit ? 'danger' : 'filled'} onClick={onConfirm ?? onClose} t={t}>
              {confirmLabel ?? labels.confirm}
            </Button>
          </>
        )}
      </View>
    </Pressable>
  )
  const scrim = (
    <Pressable
      accessible={false}
      tabIndex={-1}
      onPress={inline || !dismissible ? undefined : onClose}
      style={{
        flex: inline ? undefined : 1,
        borderRadius: px(t, rad(t, inline ? 24 : 0)),
        backgroundColor: inline ? t.scrim : undefined,
        alignItems: 'center',
        justifyContent: 'center',
        ...(inline ? { padding: px(t, 24) } : clear),
        alignSelf: inline ? 'stretch' : undefined,
      }}
    >
      {card}
    </Pressable>
  )
  if (inline) return open ? scrim : null
  return (
    <Modal transparent visible={open} animationType="fade" onRequestClose={onClose}>
      {/* The scrim covers the screen; the card is centred in what a keyboard leaves of it. */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.scrim }}>
        {scrim}
      </KeyboardAvoidingView>
      <ToastOutlet />
    </Modal>
  )
}
