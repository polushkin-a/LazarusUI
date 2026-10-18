// RN twin of web/components/tree — TreeSelect (canon: Ref - Components §16). Hardware sections → sensors with
// tri-state checkboxes that roll up; counts show ticked/total; rows that may stall polling carry a warning.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { Theme } from '@lazarus-ui/core'
import { Icon } from '../icons/Icon'
import { mono, pstate, ui, useT } from './base'

export interface TreeRow {
  path: string
  name: string
  value?: string
  warn?: boolean
}
export interface TreeSection {
  id: string
  name: string
  icon: string
  total: number
  rows: TreeRow[]
}

function Box({ t, on, mixed }: { t: Theme; on: boolean; mixed?: boolean }) {
  const fill = on || !!mixed
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: fill ? t.primary : 'transparent',
        borderWidth: fill ? 0 : 2,
        borderColor: t.onVar,
      }}
    >
      {mixed ? (
        <Icon name="remove" size={16} color={t.onPrimary} />
      ) : on ? (
        <Icon name="check" size={16} color={t.onPrimary} />
      ) : null}
    </View>
  )
}

export function TreeSelect({ sections, t: tp }: { sections: TreeSection[]; t?: Theme }) {
  const t = useT(tp)
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(sections.map((s, i) => [s.id, i === 0])),
  )
  const [on, setOn] = useState<Record<string, boolean>>({})
  const secOn = (s: TreeSection) => s.rows.filter((r) => on[r.path]).length
  const toggleSec = (s: TreeSection) => {
    const all = secOn(s) === s.rows.length
    setOn((o) => ({ ...o, ...Object.fromEntries(s.rows.map((r) => [r.path, !all])) }))
  }
  const flip = (id: string) => setOpen((o) => ({ ...o, [id]: !o[id] }))
  return (
    <View style={{ borderRadius: 22, backgroundColor: t.s2, padding: 6, gap: 1, alignSelf: 'stretch' }}>
      {sections.map((s) => {
        const n = secOn(s)
        const full = n === s.rows.length
        return (
          <View key={s.id}>
            <Pressable
              onPress={() => flip(s.id)}
              style={(st) => ({
                height: 40,
                borderRadius: 12,
                paddingHorizontal: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: pstate(st).hovered ? t.s3 : 'transparent',
              })}
            >
              <View style={{ transform: [{ rotate: open[s.id] ? '0deg' : '-90deg' }] }}>
                <Icon name="expand_more" size={20} color={t.onVar} />
              </View>
              <Pressable onPress={() => toggleSec(s)} hitSlop={6}>
                <Box t={t} on={full} mixed={n > 0 && !full} />
              </Pressable>
              <Icon name={s.icon} size={19} color={t.onVar} />
              <Text
                numberOfLines={1}
                style={{ flex: 1, minWidth: 0, ...ui(700), fontSize: 14, color: n === 0 ? t.onVar : t.on }}
              >
                {s.name}
              </Text>
              <Text style={{ ...mono(400), fontSize: 12, color: n > 0 ? t.primary : t.onVar }}>
                {n}/{s.total}
              </Text>
            </Pressable>
            {open[s.id] ? (
              <View style={{ paddingTop: 2, paddingBottom: 6 }}>
                {s.rows.map((r) => {
                  const ron = !!on[r.path]
                  return (
                    <Pressable
                      key={r.path}
                      onPress={() => setOn((o) => ({ ...o, [r.path]: !o[r.path] }))}
                      style={(st) => ({
                        height: 40,
                        borderRadius: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                        paddingLeft: 36,
                        paddingRight: 10,
                        backgroundColor: pstate(st).hovered ? t.s3 : ron ? t.s2 : 'transparent',
                      })}
                    >
                      <View style={{ width: 20 }} />
                      <Box t={t} on={ron} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Text
                            numberOfLines={1}
                            style={{ ...ui(500), fontSize: 14, color: ron ? t.on : t.onVar, flexShrink: 1 }}
                          >
                            {r.name}
                          </Text>
                          {r.warn ? (
                            <View
                              style={{
                                height: 20,
                                paddingHorizontal: 7,
                                borderRadius: 10,
                                backgroundColor: t.warnC,
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 3,
                                marginLeft: 6,
                              }}
                            >
                              <Icon name="warning" size={14} color={t.warn} />
                              <Text style={{ ...ui(700), fontSize: 11, color: t.warn }}>may stall polling</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text numberOfLines={1} style={{ ...mono(400), fontSize: 10.5, color: t.onVar }}>
                          {r.path}
                        </Text>
                      </View>
                      {r.value ? (
                        <Text style={{ ...mono(700), fontSize: 13, color: ron ? t.on : t.onVar }}>{r.value}</Text>
                      ) : null}
                    </Pressable>
                  )
                })}
              </View>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}
