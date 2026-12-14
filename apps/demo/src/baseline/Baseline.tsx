import { Text, View } from 'react-native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { px } from '../kit'
import { FIXTURES } from './fixtures'

/** Every fixture at real size (74 px cells), each wrapped in a `fx:<id>` box for the screenshot script. */
export function Baseline({ t, only }: { t: Theme; only?: string }) {
  const list = only ? FIXTURES.filter((f) => f.id.startsWith(only)) : FIXTURES
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, padding: 16, backgroundColor: t.bg }}>
      {list.map((f) => {
        const b = { width: px(f.w), height: px(f.h) }
        return (
          <View key={f.id} style={{ gap: 4 }}>
            <View testID={`fx:${f.id}`} style={[b, { backgroundColor: t.bg }]}>
              {f.el(t, b)}
            </View>
            <Text style={{ fontFamily: FONT.monoReg, fontSize: 10, color: t.onVar }}>{f.id}</Text>
          </View>
        )
      })}
    </View>
  )
}
