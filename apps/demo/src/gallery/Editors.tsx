import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { FONT, Segmented, Select, Stepper, Switch, type Theme, TextField } from '@lazarus-ui/native'
import type { Field, Value } from './schema'

/** A setting's row: its name on the left, the editor on the right. */
export function Row({ t, label, children }: { t: Theme; label: string; children: ReactNode }) {
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 40 }}
    >
      <Text style={{ fontFamily: FONT.uiMed, fontSize: 13.5, color: t.on, flexShrink: 1 }}>{label}</Text>
      {children}
    </View>
  )
}

/** The editor of one field: a text field, a stepper, a switch, a segmented choice (≤ 4) or a select. */
export function FieldEditor({
  t,
  field: f,
  value,
  onChange,
}: {
  t: Theme
  field: Field
  value: Value
  onChange: (v: Value) => void
}) {
  switch (f.type) {
    case 'text':
      return <TextField t={t} label={f.label} value={String(value)} onChange={onChange} />
    case 'num':
      return (
        <Row t={t} label={f.label}>
          <Stepper
            t={t}
            label={f.label}
            value={Number(value)}
            min={f.min}
            max={f.max}
            step={f.step}
            onChange={onChange}
          />
        </Row>
      )
    case 'bool':
      return (
        <Row t={t} label={f.label}>
          <Switch t={t} active={value === true} onValueChange={onChange} />
        </Row>
      )
    case 'pick': {
      const options = f.options.map((o) => ({ value: o, label: o }))
      return f.options.length <= 4 && f.options.join('').length <= 28 ? (
        <View style={{ gap: 6 }}>
          <Text style={{ fontFamily: FONT.uiMed, fontSize: 13.5, color: t.on }}>{f.label}</Text>
          <Segmented t={t} size={36} options={options} value={String(value)} onChange={onChange} />
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          <Text style={{ fontFamily: FONT.uiMed, fontSize: 13.5, color: t.on }}>{f.label}</Text>
          <Select
            t={t}
            label={f.label}
            placeholder={f.label}
            options={options}
            value={String(value)}
            onChange={onChange}
          />
        </View>
      )
    }
  }
}
