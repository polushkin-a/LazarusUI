import { Children, type ReactNode } from 'react'
import { Text, View } from 'react-native'
import { FONT, type Theme, TYPE, spanPx } from '@unspoken/vessel-ui-native'

/** The demo's cell: 74px (the size the tiles were designed at), 16px gap. */
const CELL = 74
export const px = (n: number) => spanPx(n, CELL)
export const box = (w: number, h: number) => ({ width: px(w), height: px(h) })

function H1({ t, children }: { t: Theme; children: ReactNode }) {
  return (
    <Text role="heading" aria-level={1} style={{ ...TYPE.headline, color: t.on }}>
      {children}
    </Text>
  )
}

export function P({ t, children, mono }: { t: Theme; children: ReactNode; mono?: boolean }) {
  return (
    <Text
      style={{
        fontFamily: mono ? FONT.monoReg : FONT.ui,
        fontSize: mono ? 12.5 : 15,
        lineHeight: mono ? 19 : 23,
        color: t.onVar,
        maxWidth: 860,
      }}
    >
      {children}
    </Text>
  )
}

/** A titled section with an intro line. */
export function Section({
  t,
  title,
  intro,
  children,
}: {
  t: Theme
  title: string
  intro?: string
  children: ReactNode
}) {
  return (
    <View style={{ gap: 14 }}>
      <H1 t={t}>{title}</H1>
      {intro ? <P t={t}>{intro}</P> : null}
      <View style={{ gap: 22, marginTop: 8 }}>{children}</View>
    </View>
  )
}

/** One renderer's half of a section: a card with a "React Native · @unspoken/vessel-ui-native" style header. */
export function Pane({
  t,
  label,
  pkg,
  note,
  children,
}: {
  t: Theme
  label: string
  pkg: string
  note?: string
  children: ReactNode
}) {
  return (
    <View
      style={{
        backgroundColor: t.bg,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: t.outline,
        padding: 22,
        gap: 18,
        minWidth: 0,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <Text style={{ fontFamily: FONT.uiExtra, fontSize: 18, fontWeight: '800', color: t.on }}>{label}</Text>
        <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.onVar }}>{pkg}</Text>
      </View>
      {note ? <P t={t}>{note}</P> : null}
      {children}
    </View>
  )
}

/** Side-by-side panes that wrap to a column when narrow. */
export function Panes({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 22, alignItems: 'flex-start' }}>
      {Children.map(children, (c) => (
        <View style={{ flexGrow: 1, flexBasis: 420, minWidth: 0 }}>{c}</View>
      ))}
    </View>
  )
}
